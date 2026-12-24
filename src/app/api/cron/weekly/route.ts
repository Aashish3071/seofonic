import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { publishToSite } from "@/lib/content/publish";
import { applyModeToArticles, autoApprove, autoPublishable, markPublishFailed, WorkflowError } from "@/lib/content/workflow";
import { pickDue, rerun } from "@/lib/engine/weekly";
import { crawlInFlight, fullCrawlOn, startFullCrawl } from "@/lib/crawler/background";
import { visibleCrawl } from "@/lib/crawler/lifecycle";
import { adminClient } from "@/lib/store/admin";
import { ownsDomain } from "@/lib/ownership";
import type { WorkspaceState } from "@/lib/types";

export const maxDuration = 60;
// Stop starting a new website once this much of the minute has gone.
const BUDGET_MS = 30_000;
// Scheduled publishing goes first and gets this much of it.
const PUBLISH_BUDGET_MS = 20_000;

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const sent = request.headers.get("authorization") ?? "";
  const want = "Bearer " + secret;
  return !!secret && sent.length === want.length && timingSafeEqual(Buffer.from(sent), Buffer.from(want));
}

/**
 * Runs once a day from Vercel Cron. First it sends articles whose date has
 * come to the user's webhook, as each workspace's agent mode allows. Then it re-checks the websites whose
 * analysis is a week old or more, oldest first, for as long as the time
 * allows; the rest wait for the next day.
 */
export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  const db = adminClient();
  if (!db) return NextResponse.json({ error: "SUPABASE_SECRET_KEY isn’t set, so the weekly re-run is off." }, { status: 503 });

  const started = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await db
    .from("seofonic_workspaces")
    .select("id, hostname, challenge, ranAt:state->analysis->>ranAt, crawl:state->crawl")
    .gt("trial_end", new Date().toISOString());
  if (error) return NextResponse.json({ error: "Workspaces couldn’t be read." }, { status: 500 });

  const published = await publishDue(db, today, started);

  // Reconcile stale runs even if the quick analysis is too recent for a weekly check.
  for (const site of data ?? []) {
    if (Date.now() - started > BUDGET_MS) break;
    const crawl = site.crawl as unknown as WorkspaceState["crawl"];
    if (!crawl || visibleCrawl(crawl) === crawl) continue;
    const { data: row } = await db.from("seofonic_workspaces").select("state, revision").eq("id", site.id).single();
    if (!row) continue;
    const state = row.state as WorkspaceState;
    const failed = visibleCrawl(state.crawl);
    if (failed === state.crawl) continue;
    await db.from("seofonic_workspaces")
      .update({ state: { ...state, crawl: failed }, revision: row.revision + 1 })
      .eq("id", site.id).eq("revision", row.revision);
  }
  const due = pickDue((data ?? []) as { id: string; hostname: string; challenge: string; ranAt: string | null }[], today);
  const done: string[] = [];
  // With Seofonic's own crawler switched on, each due website gets a full
  // background crawl (up to 100 pages, then the analysis) instead.
  if (fullCrawlOn()) {
    const queued = await queueFullCrawls(db, due.map((s) => s.id));
    return NextResponse.json({ due: due.length, queued, published });
  }
  for (const site of due) {
    if (Date.now() - started > BUDGET_MS) break;
    const { data: row } = await db
      .from("seofonic_workspaces")
      .select("state, revision")
      .eq("id", site.id)
      .single();
    if (!row) continue;
    if (await reserve(site.id, "crawl")) continue;
    const state = await rerun(row.state as WorkspaceState, site.hostname, {
      today,
      workspaceId: site.id,
      ownershipVerified: await ownsDomain(site.hostname, site.challenge),
    });
    // Saved only if nobody changed the workspace meanwhile.
    const { error: saveError } = await db
      .from("seofonic_workspaces")
      .update({ state, revision: row.revision + 1 })
      .eq("id", site.id)
      .eq("revision", row.revision);
    if (!saveError) done.push(site.hostname);
  }
  return NextResponse.json({ due: due.length, rerun: done.length, published });
}

/** Marks each website's crawl as asked for, then asks the background job to run it. */
async function queueFullCrawls(db: NonNullable<ReturnType<typeof adminClient>>, ids: string[]) {
  let queued = 0;
  for (const id of ids) {
    const { data: row } = await db.from("seofonic_workspaces").select("state, revision").eq("id", id).single();
    if (!row) continue;
    const state = row.state as WorkspaceState;
    if (crawlInFlight(state.crawl)) continue;
    if (await reserve(id, "crawl")) continue;
    const requestedAt = new Date().toISOString();
    state.crawl = { status: "queued", requestedAt };
    const { data: saved } = await db
      .from("seofonic_workspaces")
      .update({ state, revision: row.revision + 1 })
      .eq("id", id)
      .eq("revision", row.revision)
      .select("id");
    if (!saved?.length) continue;
    try {
      await startFullCrawl(id, requestedAt);
      queued += 1;
    } catch {
      state.crawl = {
        status: "failed", requestedAt, finishedAt: new Date().toISOString(),
        message: "The scheduled check couldn’t start. Try again from Connections.",
      };
      console.error("Scheduled crawl submission failed", { requestedAt });
      await db.from("seofonic_workspaces")
        .update({ state, revision: row.revision + 2 })
        .eq("id", id).eq("revision", row.revision + 1);
    }
  }
  return queued;
}

/**
 * Sends scheduled articles whose date has come, and, for workspaces in
 * autonomous mode whose owner pre-authorized it, passing articles whose date
 * has come. The agent mode is read again at send time, so a scheduled article
 * in a workspace switched to advisory waits for a person instead. If saving
 * loses to a change made meanwhile, the next run sends the same delivery id
 * again, so the site can ignore the repeat.
 */
async function publishDue(db: NonNullable<ReturnType<typeof adminClient>>, today: string, started: number) {
  const active = new Date().toISOString();
  const [scheduled, autonomous] = await Promise.all([
    db
      .from("seofonic_workspaces")
      .select("id")
      .gt("trial_end", active)
      .filter("state->articles", "cs", JSON.stringify([{ state: "scheduled" }])),
    db
      .from("seofonic_workspaces")
      .select("id")
      .gt("trial_end", active)
      .eq("state->>agentMode", "autonomous")
      .eq("state->agentSettings->>autoPublish", "true"),
  ]);
  const ids = [...new Set([...(scheduled.data ?? []), ...(autonomous.data ?? [])].map((r) => (r as { id: string }).id))];
  let sent = 0;
  for (const id of ids) {
    if (Date.now() - started > PUBLISH_BUDGET_MS) break;
    const { data: row } = await db.from("seofonic_workspaces").select("state, revision").eq("id", id).single();
    if (!row) continue;
    const state = row.state as WorkspaceState;
    const now = new Date();
    const before = JSON.stringify(state.articles);
    // Anything the current mode no longer allows stops waiting to be sent.
    applyModeToArticles(state, now);
    for (const a of autoPublishable(state, today)) autoApprove(state, a.id, now, today);
    const due = state.articles.filter((a) => a.state === "scheduled" && a.scheduledDate && a.scheduledDate <= today);
    for (const article of due) {
      if (Date.now() - started > PUBLISH_BUDGET_MS) break;
      try {
        const by = article.approval?.auto ? article.approval.by : `Scheduled, approved by ${article.approval?.by ?? "a person"}`;
        const result = await publishToSite(state, article.id, by, now, { via: "schedule", workspaceId: id });
        if (result.ok) sent += 1;
      } catch (e) {
        if (!(e instanceof WorkflowError)) throw e;
        markPublishFailed(state, article.id, e.message, now.toISOString());
      }
    }
    if (JSON.stringify(state.articles) === before) continue;
    await db
      .from("seofonic_workspaces")
      .update({ state, revision: row.revision + 1 })
      .eq("id", id)
      .eq("revision", row.revision);
  }
  return sent;
}
