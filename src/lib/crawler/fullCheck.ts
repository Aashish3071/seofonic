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
import { ownsDomain } from "@/lib/ownership";
import { siteHost } from "@/lib/site";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";
import type { CrawlRun, WorkspaceState } from "@/lib/types";
import { deepCrawl, type DeepCrawlOptions } from "./deep";

type Row = { hostname: string; challenge: string; state: WorkspaceState; revision: number };
const SAVE_TRIES = 5;

async function load(db: SupabaseClient, id: string): Promise<Row | null> {
  const { data } = await db
    .from("seofonic_workspaces")
    .select("hostname, challenge, state, revision")
    .eq("id", id)
    .gt("trial_end", new Date().toISOString())
    .maybeSingle();
  return (data as Row | null) ?? null;
}

/** Applies a change to the newest copy of the workspace and saves it. False if it couldn't be saved. */
export async function saveChange(db: SupabaseClient, id: string, change: (state: WorkspaceState, row: Row) => void) {
  for (let i = 0; i < SAVE_TRIES; i += 1) {
    const row = await load(db, id);
    if (!row) return false;
    const state = structuredClone(row.state);
    change(state, row);
    const { data } = await db
      .from("seofonic_workspaces")
      .update({ state, revision: row.revision + 1 })
      .eq("id", id)
      .eq("revision", row.revision)
      .select("id");
    if (data?.length) return true;
  }
  return false;
}

const setCrawl = (patch: Partial<CrawlRun>) => (state: WorkspaceState) => {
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
  opts: { crawl?: DeepCrawlOptions; today?: string; analyse?: boolean } = {},
): Promise<FullCheckResult> {
  const row = await load(db, workspaceId);
  if (!row) return { status: "gone", message: "The workspace is gone or its trial has ended." };
  const startedAt = new Date().toISOString();
  await saveChange(db, workspaceId, setCrawl({ status: "running", startedAt, message: undefined, finishedAt: undefined }));

  const fail = async (message: string): Promise<FullCheckResult> => {
    await saveChange(db, workspaceId, setCrawl({ status: "failed", finishedAt: new Date().toISOString(), message }));
    return { status: "failed", message };
  };

  let result: Awaited<ReturnType<typeof deepCrawl>>;
  try {
    result = await deepCrawl(row.state.websiteDomain || "https://" + row.hostname, opts.crawl);
  } catch (e) {
    return fail(`The home page couldn’t be read: ${e instanceof Error ? e.message : "no answer"}.`);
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
  });
  if (!saved) return { status: "failed", message: "The crawl finished but its result couldn’t be saved." };

  if (opts.analyse !== false) {
    const fresh = await load(db, workspaceId);
    if (fresh) {
      const today = opts.today ?? new Date().toISOString().slice(0, 10);
      const data = await collectDataset(fresh.state, {
        today,
        ownershipVerified: await ownsDomain(fresh.hostname, fresh.challenge),
      });
      const analysis = await analyse(data, { today, writer: gatewayWriter(), previous: fresh.state.analysis ?? null });
      await saveChange(db, workspaceId, (state) => {
        state.analysis = analysis;
      });
    }
  }
  return { status: "done", pages: check.pages.length, rendered: check.rendered };
}
