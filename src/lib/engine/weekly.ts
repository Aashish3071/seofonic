import { refreshKeywords } from "@/lib/seo/keywords";
import { rescoreKeyword } from "@/lib/keywords/engine";
/**
 * The weekly re-run: check the website again and run the analysis, so the
 * checks on actions marked done happen without anyone pressing a button.
 */
import { crawlSite } from "@/lib/crawler/site";
import { siteHost, workspaceOrigin } from "@/lib/site";
import { tidyState } from "@/lib/store/tidy";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";
import type { WorkspaceState } from "@/lib/types";
import { collectDataset, gatewayWriter } from "./collect";
import { analyse } from "./run";

export { RERUN_AFTER_DAYS, dueForRerun, pickDue } from "./schedule";

/** Re-checks the site and re-runs the analysis on one workspace's state. */
export async function rerun(
  state: WorkspaceState,
  hostname: string,
  opts: { workspaceId?: string; today: string; ownershipVerified: boolean; crawlBudgetMs?: number },
): Promise<WorkspaceState> {
  const next: WorkspaceState = { ...state };
  try {
    const { home, ...check } = await crawlSite(workspaceOrigin(hostname, state.websiteDomain), {
      budgetMs: opts.crawlBudgetMs ?? 25_000,
    });
    if (siteHost(home.page.finalUrl) === hostname) {
      next.siteCheck = check;
      next.latestAudit = home.report;
      next.tasks = syncAuditTasks(state.tasks ?? [], home.report);
    }
  } catch {
    console.error("seo.weekly_crawl_failed", { workspaceId: opts.workspaceId });
    // The site didn't answer; the analysis still runs on the last check.
  }
  const data = await collectDataset(tidyState(next, hostname), { workspaceId: opts.workspaceId, today: opts.today, ownershipVerified: opts.ownershipVerified });
  if (data.keywords.length) next.keywords = refreshKeywords(next.keywords, data.keywords, new Date().toISOString()).map(k => rescoreKeyword(k, data.pages));
  next.analysis = await analyse(data, { today: opts.today, writer: gatewayWriter(), previous: state.analysis ?? null });
  return next;
}
