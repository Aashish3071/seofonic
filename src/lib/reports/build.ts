/**
 * FR-018 reports: what happened on one website over a week or a month, and
 * what is waiting. Built only from the workspace's own saved data. A section
 * with nothing in it is left empty; nothing is ever filled in with examples.
 */
import type { Metric } from "@/lib/engine/metric";
import type { Recommendation } from "@/lib/engine/recommend";
import type { WorkspaceState } from "@/lib/types";

export type ReportKind = "weekly" | "monthly";

export interface ReportLine {
  title: string;
  detail?: string;
  /** A page or article address, when there is one. */
  url?: string;
}

export interface SearchChange {
  label: string;
  now: number;
  before: number | null;
  unit: string;
}

export interface Report {
  kind: ReportKind;
  hostname: string;
  organizationName: string;
  /** First and last day covered, YYYY-MM-DD, inclusive. */
  from: string;
  to: string;
  completedTasks: ReportLine[];
  publishedArticles: ReportLine[];
  opportunities: ReportLine[];
  issues: ReportLine[];
  pendingApprovals: ReportLine[];
  upcoming: ReportLine[];
  /** Measured Search Console totals for the analysis window, or null. */
  search: { from: string; to: string; rows: SearchChange[] } | null;
  /** Health score from the latest check, or null when there is no check. */
  healthScore: number | null;
  /** When the data in the report was last checked. */
  lastCheckedAt: string | null;
}

const day = (iso: string) => iso.slice(0, 10);
const within = (iso: string | null | undefined, from: string, to: string) =>
  !!iso && day(iso) >= from && day(iso) <= to;
const MAX_LINES = 5;

/**
 * The days a report sent at `now` covers: the last full week, Monday to
 * Sunday, or the last calendar month.
 */
export function reportPeriod(kind: ReportKind, now: Date) {
  if (kind === "weekly") {
    const sinceMonday = (now.getUTCDay() + 6) % 7;
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - sinceMonday - 1));
    const start = new Date(end);
    start.setUTCDate(end.getUTCDate() - 6);
    return { from: day(start.toISOString()), to: day(end.toISOString()) };
  }
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
  return { from: day(start.toISOString()), to: day(last.toISOString()) };
}

function measured(m: Metric | undefined | null): number | null {
  return m && m.label === "measured" && typeof m.value === "number" ? m.value : null;
}

function actionLine(a: Recommendation): ReportLine {
  return { title: a.title, detail: a.why, url: a.page };
}

export function buildReport(
  state: WorkspaceState,
  hostname: string,
  kind: ReportKind,
  now: Date,
): Report {
  const { from, to } = reportPeriod(kind, now);
  const today = day(now.toISOString());
  const analysis = state.analysis;
  const tasks = state.tasks ?? [];
  const articles = state.articles ?? [];

  const completedTasks: ReportLine[] = [
    ...tasks
      .filter((t) => t.lifecycle === "executed_verified" && within(t.checkedAt, from, to))
      .map((t) => ({ title: t.title, detail: "A later check no longer finds the problem.", url: t.targetUrl ?? undefined })),
    ...(analysis?.closed ?? [])
      .filter((a) => a.status === "done" && within(a.doneAt, from, to))
      .map((a) => ({ title: a.title, detail: a.check?.summary, url: a.page })),
  ];

  const publishedArticles: ReportLine[] = articles
    .filter((a) => a.publication && !a.publication.withdrawnAt && within(a.publication.at, from, to))
    .map((a) => ({ title: a.title, url: a.publication?.url ?? undefined }));

  const open = (analysis?.actions ?? []).filter((a) => a.status === "open");
  const issues = open.filter((a) => a.severity === "critical" || a.blocker);
  const issueLines: ReportLine[] = [
    ...issues.map(actionLine),
    ...tasks
      .filter((t) => t.severity === "critical" && !["executed_verified", "rejected", "cancelled"].includes(t.lifecycle))
      .filter((t) => !issues.some((a) => a.title === t.title))
      .map((t) => ({ title: t.title, detail: t.fix, url: t.targetUrl ?? undefined })),
  ];
  const opportunities = open.filter((a) => !issues.includes(a)).map(actionLine);

  const pendingApprovals: ReportLine[] = [
    ...articles
      .filter((a) => a.state === "pending approval")
      .map((a) => ({ title: a.title, detail: "Article waiting for approval." })),
    ...tasks
      .filter((t) => t.lifecycle === "awaiting_approval")
      .map((t) => ({ title: t.title, detail: "Change waiting for approval.", url: t.targetUrl ?? undefined })),
  ];

  const until = new Date(now);
  until.setUTCDate(until.getUTCDate() + (kind === "weekly" ? 7 : 30));
  const horizon = day(until.toISOString());
  const dated: (ReportLine & { on: string })[] = [
    ...articles
      .filter((a) => a.state === "scheduled" && a.scheduledDate && a.scheduledDate >= today && a.scheduledDate <= horizon)
      .map((a) => ({ on: a.scheduledDate!, title: a.title, detail: `Scheduled to publish on ${a.scheduledDate}.` })),
    ...(state.contentPlan?.items ?? [])
      .filter((i) => (i.status === "planned" || i.status === "writing") && i.publishDate >= today && i.publishDate <= horizon)
      .filter((i) => !i.articleId || !articles.some((a) => a.id === i.articleId && a.state === "scheduled"))
      .map((i) => ({ on: i.publishDate, title: i.topic, detail: `Planned for ${i.publishDate}.` })),
    ...tasks
      .filter((t) => t.dueDate && t.dueDate >= today && t.dueDate <= horizon && ["discovered", "analyzed", "queued", "failed_retry"].includes(t.lifecycle))
      .map((t) => ({ on: t.dueDate!, title: t.title, detail: `Due ${t.dueDate}.`, url: t.targetUrl ?? undefined })),
  ];
  const upcoming: ReportLine[] = dated
    .sort((a, b) => a.on.localeCompare(b.on))
    .map((l) => ({ title: l.title, detail: l.detail, url: l.url }));

  let search: Report["search"] = null;
  const s = analysis?.scores?.search;
  if (s?.period) {
    const rows: SearchChange[] = [];
    const add = (label: string, unit: string, m: Metric, p: Metric | undefined) => {
      const v = measured(m);
      if (v !== null) rows.push({ label, unit, now: v, before: measured(p) });
    };
    add("Clicks from Google", "", s.clicks, s.previous?.clicks);
    add("Times shown in Google", "", s.impressions, s.previous?.impressions);
    add("Average position", "", s.position, s.previous?.position);
    if (rows.length) search = { from: s.period.from, to: s.period.to, rows };
  }

  const audit = state.latestAudit;
  return {
    kind,
    hostname,
    organizationName: state.organizationName,
    from,
    to,
    completedTasks: completedTasks.slice(0, MAX_LINES * 2),
    publishedArticles,
    opportunities: opportunities.slice(0, MAX_LINES),
    issues: issueLines.slice(0, MAX_LINES),
    pendingApprovals: pendingApprovals.slice(0, MAX_LINES * 2),
    upcoming: upcoming.slice(0, MAX_LINES * 2),
    search,
    healthScore: audit?.crawledAt && audit.knownChecksCount > 0 ? audit.healthScore : null,
    lastCheckedAt: analysis?.ranAt ?? state.siteCheck?.checkedAt ?? audit?.crawledAt ?? null,
  };
}

/** True when the report has something real to say; an empty report isn't sent. */
export function hasContent(r: Report) {
  return (
    r.lastCheckedAt !== null &&
    (r.completedTasks.length + r.publishedArticles.length + r.opportunities.length +
      r.issues.length + r.pendingApprovals.length + r.upcoming.length > 0 ||
      r.search !== null || r.healthScore !== null)
  );
}
