/**
 * The weekly re-run: check the website again and run the analysis, so the
 * checks on actions marked done happen without anyone pressing a button.
 */
import { crawlSite } from "@/lib/crawler/site";
import { siteHost } from "@/lib/site";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";
import type { WorkspaceState } from "@/lib/types";
import { collectDataset, gatewayWriter } from "./collect";
import { analyse } from "./run";

export { RERUN_AFTER_DAYS, dueForRerun, pickDue } from "./schedule";

/** Re-checks the site and re-runs the analysis on one workspace's state. */
export async function rerun(
  state: WorkspaceState,
  hostname: string,
  opts: { today: string; ownershipVerified: boolean; crawlBudgetMs?: number },
): Promise<WorkspaceState> {
  const next: WorkspaceState = { ...state };
  try {
    const { home, ...check } = await crawlSite(state.websiteDomain || "https://" + hostname, {
      budgetMs: opts.crawlBudgetMs ?? 25_000,
    });
    if (siteHost(home.page.finalUrl) === hostname) {
      next.siteCheck = check;
      next.latestAudit = home.report;
      next.tasks = syncAuditTasks(state.tasks ?? [], home.report);
    }
  } catch {
    // The site didn't answer; the analysis still runs on the last check.
  }
  const data = await collectDataset(next, { today: opts.today, ownershipVerified: opts.ownershipVerified });
  next.analysis = await analyse(data, { today: opts.today, writer: gatewayWriter(), previous: state.analysis ?? null });
  return next;
}
