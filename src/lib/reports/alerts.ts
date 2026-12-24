/**
 * FR-018 alerts: things that went wrong or need someone soon. Each alert has
 * a key that stays the same for the same event, so it's emailed once only
 * (the email log in the database refuses a second row with that key).
 *
 * Only events from the last few days count, so an old failure doesn't
 * arrive as news the first time emails are switched on.
 */
import { destinationName, sendsToSite } from "@/lib/content/destination";
import { monthlyUsage } from "@/lib/content/articles";
import { visibleCrawl } from "@/lib/crawler/lifecycle";
import type { WorkspaceState } from "@/lib/types";

export type AlertKind = "failed_job" | "disconnected" | "critical_issue" | "usage_limit";

export interface Alert {
  /** Stable for the same event, so it's sent once. */
  key: string;
  kind: AlertKind;
  title: string;
  detail: string;
  /** Where in the workspace to fix it. */
  path: string;
}

/** How old an event can be and still be emailed. */
export const ALERT_WINDOW_DAYS = 3;

const recent = (iso: string | null | undefined, now: Date) => {
  if (!iso) return false;
  const t = Date.parse(iso);
  return Number.isFinite(t) && t <= now.getTime() + 60_000 && now.getTime() - t <= ALERT_WINDOW_DAYS * 86_400_000;
};

export function findAlerts(state: WorkspaceState, now: Date): Alert[] {
  const alerts: Alert[] = [];

  // Failed jobs: the background website check, and articles that didn't publish.
  const crawl = visibleCrawl(state.crawl);
  if (crawl?.status === "failed" && recent(crawl.finishedAt ?? crawl.requestedAt, now)) {
    alerts.push({
      key: `crawl_failed:${crawl.requestedAt}`,
      kind: "failed_job",
      title: "The website check didn’t finish",
      detail: crawl.message || "The background check of your website stopped before it finished.",
      path: "/app",
    });
  }
  for (const a of state.articles ?? []) {
    if (!a.publishError || !recent(a.publishError.at, now)) continue;
    alerts.push({
      key: `publish_failed:${a.id}:${a.publishError.at}`,
      kind: "failed_job",
      title: `“${a.title}” didn’t publish`,
      detail: a.publishError.message,
      path: "/app",
    });
  }

  // Disconnected integrations: a connection whose last check failed.
  const sc = state.searchConsole;
  if (sc && sc.ok === false && recent(sc.checkedAt, now)) {
    alerts.push({
      key: `search_console:${sc.checkedAt}`,
      kind: "disconnected",
      title: "Search Console can’t be read",
      detail: sc.message || `Seofonic couldn’t read ${sc.property} in Search Console.`,
      path: "/app",
    });
  }
  const hook = state.publishing?.test;
  if (sendsToSite(state.publishing) && hook && !hook.ok && recent(hook.at, now)) {
    alerts.push({
      key: `webhook:${hook.at}`,
      kind: "disconnected",
      title:
        state.publishing?.kind === "webhook"
          ? "Your website’s publishing address didn’t answer"
          : `Seofonic can’t publish to ${destinationName(state.publishing)} any more`,
      detail: hook.message,
      path: "/app",
    });
  }

  // Critical issues: open actions marked critical in the latest analysis.
  const analysis = state.analysis;
  if (analysis && recent(analysis.ranAt, now)) {
    for (const action of analysis.actions ?? []) {
      if (action.status !== "open" || action.severity !== "critical") continue;
      alerts.push({
        key: `critical:${action.findingId}`,
        kind: "critical_issue",
        title: action.title,
        detail: action.why,
        path: "/app",
      });
    }
  }

  // Usage limits: the monthly article allowance is used up.
  const { used, limit, month } = monthlyUsage(state, now);
  if (typeof limit === "number" && limit > 0 && used >= limit) {
    alerts.push({
      key: `articles_used_up:${month}`,
      kind: "usage_limit",
      title: "This month’s articles are used up",
      detail: `This website has used all ${limit} article drafts for ${month}. New drafts can start again next month.`,
      path: "/app",
    });
  }
  return alerts;
}
