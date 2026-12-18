import { refreshKeywords } from "@/lib/seo/keywords";
import { rescoreKeyword } from "@/lib/keywords/engine";
/**
 * One full check of a workspace's website, run by the background job:
 * Seofonic's own crawler reads up to 100 pages, the result is saved over the
 * last whole-site check, and the analysis runs again on it.
 *
 * Saving re-reads the workspace and only writes if nobody changed it
 * meanwhile, so a person's edits made during the crawl are never lost.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { collectDataset, gatewayWriter } from "@/lib/engine/collect";
import { analyse } from "@/lib/engine/run";
import { tidyState } from "@/lib/store/tidy";
import { ownsDomain } from "@/lib/ownership";
import { currentRequest } from "./lifecycle";
import { siteHost, onWorkspaceSite, workspaceOrigin } from "@/lib/site";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";
import type { CrawlRun, WorkspaceState } from "@/lib/types";
import { MemoryPressure } from "./resources";
import { deepCrawl, type Checkpoint, type DeepCrawlOptions } from "./deep";

type Row = { hostname: string; challenge: string; state: WorkspaceState; revision: number };
const SAVE_TRIES = 5;

async function load(db: SupabaseClient, id: string): Promise<Row | null> {
  const { data, error } = await db
    .from("seofonic_workspaces")
    .select("hostname, challenge, state, revision")
    .eq("id", id)
    .gt("trial_end", new Date().toISOString())
    .maybeSingle();
  if (error) throw error;
  return (data as Row | null) ?? null;
}

/** Applies a change to the newest copy of the workspace and saves it. False if it couldn't be saved. */
export async function saveChange(db: SupabaseClient, id: string, change: (state: WorkspaceState, row: Row) => void, guard?: (row: Row) => boolean) {
  for (let i = 0; i < SAVE_TRIES; i += 1) {
    const row = await load(db, id);
    if (!row || (guard && !guard(row))) return false;
    const state = structuredClone(row.state);
    change(state, row);
    const { data } = await db
      .from("seofonic_workspaces")
      .update({ state, revision: row.revision + 1 })
      .eq("id", id)
      .eq("revision", row.revision)
      .gt("trial_end", new Date().toISOString())
      .select("id");
    if (data?.length) return true;
  }
  return false;
}

type Running = CrawlRun & { runId?: string; attempt?: number; checkpoint?: Checkpoint };
const setCrawl = (patch: Partial<Running>) => (state: WorkspaceState) => {
  state.crawl = { requestedAt: patch.startedAt ?? new Date().toISOString(), ...state.crawl, ...patch } as CrawlRun;
};

export interface FullCheckResult {
  status: "done" | "failed" | "gone";
  pages?: number;
  rendered?: number;
  message?: string;
}

export async function runFullCheck(
  db: SupabaseClient,
  workspaceId: string,
  opts: { runId?: string; attempt?: number; requestedAt?: string; crawl?: DeepCrawlOptions; today?: string; analyse?: boolean } = {},
): Promise<FullCheckResult> {
  const row = await load(db, workspaceId);
  if (!row) return { status: "gone", message: "The workspace is gone or its trial has ended." };
  const startedAt = new Date().toISOString();
  const requestedAt = opts.requestedAt;
  const attempt = opts.attempt ?? 1;
  const current = (fresh: Row) => fresh.hostname === row.hostname &&
    (requestedAt === undefined || currentRequest(fresh.state.crawl, requestedAt));
  const active = (fresh: Row) => current(fresh) && fresh.state.crawl?.startedAt === startedAt &&
    (fresh.state.crawl as Running)?.runId === opts.runId;
  const started = await saveChange(db, workspaceId,
    setCrawl({ status: "running", startedAt, runId: opts.runId, attempt, message: undefined, finishedAt: undefined }),
    (fresh) => {
      const crawl = fresh.state.crawl as Running | undefined;
      return current(fresh) && (crawl?.status === "queued" ||
        (!!opts.runId && crawl?.runId === opts.runId && attempt > (crawl.attempt ?? 0)));
    });
  if (!started) return { status: "gone", message: "This crawl is no longer current." };

  const fail = async (message: string): Promise<FullCheckResult> => {
    await saveChange(db, workspaceId, setCrawl({ status: "failed", checkpoint: undefined, finishedAt: new Date().toISOString(), message }), active);
    return { status: "failed", message };
  };

  let result: Awaited<ReturnType<typeof deepCrawl>>;
  try {
    if (row.state.websiteDomain && !onWorkspaceSite(row.hostname, row.state.websiteDomain))
      return fail("The saved address belongs to another website. Run a new website check.");
    result = await deepCrawl(workspaceOrigin(row.hostname, row.state.websiteDomain), {
      ...opts.crawl,
      resume: (row.state.crawl as Running)?.checkpoint,
      checkpoint: async (checkpoint) => {
        const saved = await saveChange(db, workspaceId, setCrawl({
          checkpoint, message: `${checkpoint.read.length + 1} pages checked so far.`,
        }), active);
        if (!saved) throw new Error("The crawl is no longer current.");
      },
    });
  } catch (e) {
    if (e instanceof MemoryPressure && opts.runId && attempt < 2) throw e;
    return fail(`The website check stopped: ${e instanceof Error ? e.message : "no answer"}.`);
  }
  const { home, ...check } = result;
  if (siteHost(home.page.finalUrl) !== row.hostname)
    return fail("The home page now redirects to another website, so it couldn’t be checked.");

  const saved = await saveChange(db, workspaceId, (state) => {
    state.siteCheck = check;
    state.latestAudit = home.report;
    state.tasks = syncAuditTasks(state.tasks ?? [], home.report);
    state.crawl = { ...(state.crawl ?? { requestedAt: startedAt }), status: "done", startedAt, finishedAt: new Date().toISOString() };
    delete state.crawl.message;
    delete (state.crawl as Running).checkpoint;
  }, active);
  if (!saved) return { status: "failed", message: "The crawl finished but its result couldn’t be saved." };

  if (opts.analyse !== false) {
    const fresh = await load(db, workspaceId);
    if (fresh && fresh.state.crawl?.startedAt === startedAt) {
      const today = opts.today ?? new Date().toISOString().slice(0, 10);
      const data = await collectDataset(tidyState(fresh.state, fresh.hostname), {
        today,
        workspaceId,
        ownershipVerified: await ownsDomain(fresh.hostname, fresh.challenge),
      });
      const analysis = await analyse(data, { today, writer: gatewayWriter(), previous: fresh.state.analysis ?? null });
      await saveChange(db, workspaceId, (state) => {
        if (data.keywords.length) state.keywords = refreshKeywords(state.keywords, data.keywords, new Date().toISOString()).map(k => rescoreKeyword(k, data.pages));
        state.analysis = analysis;
      }, (latest) => latest.state.crawl?.startedAt === startedAt && latest.state.crawl.status === "done" && latest.state.analysis?.ranAt === fresh.state.analysis?.ranAt);
    }
  }
  return { status: "done", pages: check.pages.length, rendered: check.rendered };
}
