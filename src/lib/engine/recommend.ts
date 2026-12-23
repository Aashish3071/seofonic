/**
 * Stages 5 and 6: findings become recommendations, then a ranked list.
 * Everything here is deterministic. AI only writes drafts (see drafts.ts).
 */
import { metric, type Metric } from "./metric";
import type {
  CheckWindow,
  Confidence,
  Dataset,
  Effort,
  Evidence,
  Finding,
  Severity,
} from "./model";
import type { Rule } from "./rules/rule";
import { pageTotals } from "./searchData";
import type { Period } from "./metric";
import { addDays, roundForDisplay } from "./stats";
import { hostOf, pathOf } from "./text";

export type Gain =
  | {
      kind: "forecast";
      low: number;
      high: number;
      unit: string;
      label: "estimated";
      basis: string;
    }
  | { kind: "at_stake"; what: string; metric: Metric; extra?: { what: string; metric: Metric } }
  | { kind: "none"; text: string };

export interface Draft {
  kind: "title_description" | "robots" | "schema" | "brief" | "note" | "answer" | "outline";
  /** Plain text, or JSON for title_description ({"title","description"}). */
  content: string;
  byAi: boolean;
  /** Shown above the draft. */
  label: string;
  /** Checks the draft passed before it was shown. */
  checks: string[];
}

export interface CheckResult {
  status: "waiting" | "improved" | "no_change" | "worse" | "not_enough_data" | "fixed" | "still_failing";
  summary: string;
  checkedAt: string;
  before?: Metric;
  after?: Metric;
  control?: { before: Metric; after: Metric };
}

export interface Baseline {
  metric: string;
  value: number | null;
  period: Period | null;
  controlValue: number | null;
}

export interface Recommendation {
  id: string;
  findingId: string;
  ruleId: string;
  ruleVersion: number;
  ruleName: string;
  actionType: string;
  /** What to do, in one line. */
  title: string;
  why: string;
  evidence: Evidence[];
  draft: Draft | null;
  /** Why there is no draft, when one would help. */
  draftNote?: string;
  gain: Gain;
  confidence: Confidence;
  effort: Effort;
  severity: Severity;
  /** Stops search engines or AI search from reading the site. */
  blocker: boolean;
  /**
   * Set when the fix changes robots rules, canonical tags, indexing or
   * redirects (PRD FR-017): never done by Seofonic, in any agent mode, and
   * worth a separate review before anyone changes the site.
   */
  highRisk?: string;
  owner: string;
  fixBy: string;
  checkAfter: CheckWindow;
  page?: string;
  query?: string;
  status: "open" | "done" | "dismissed";
  doneAt?: string;
  baseline?: Baseline;
  check?: CheckResult;
  /** Unit-free share of the site's traffic or answers at stake, for ordering. */
  stakeShare: number;
}

export const DAYS_TO_FIX: Record<Severity, number> = { critical: 2, high: 5, medium: 10, low: 21 };
const EFFORT_WEIGHT: Record<Effort, number> = { small: 1, medium: 2, large: 3 };
const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

/** High: measured and well above the minimums. Medium: estimated or near a threshold. Low: both. */
export function confidenceOf(f: Pick<Finding, "margins" | "usesEstimates">): Confidence {
  const m = f.margins.length ? Math.min(...f.margins) : 1;
  if (f.usesEstimates) return m < 1.1 ? "low" : "medium";
  return m >= 1.5 ? "high" : "medium";
}

/** "the “Eggless chocolate cake” page", from the page's main heading or its address. */
export function pageName(url: string | undefined, data: Dataset): string {
  if (!url) return "the site";
  const audit = data.pages.find((a) => pathOf(a.url) === pathOf(url));
  const h1 = audit?.signals?.h1;
  if (h1) return `the “${h1}” page`;
  const path = pathOf(url);
  if (path === "/" || !path) return "the home page";
  const slug = path.split("/").filter(Boolean).pop()!.replace(/[-_]+/g, " ").trim();
  return `the “${slug.charAt(0).toUpperCase() + slug.slice(1)}” page`;
}

const effortFromIssue = (e: unknown): Effort => (e === "high" ? "large" : e === "medium" ? "medium" : "small");

function titleFor(f: Finding, data: Dataset): string {
  const page = pageName(f.subject.page, data);
  const d = f.data;
  switch (f.ruleId) {
    case "T1":
      return `New title and description for ${page}`;
    case "T2":
      return `Strengthen ${page} for “${f.subject.query}”: add a section that answers it and link to it from related pages`;
    case "T3":
      return `New page for “${(d.queries as string[])[0]}”`;
    case "T4":
      return `Pick one page for “${f.subject.query}” and merge or redirect the other`;
    case "T5":
      return d.serpChange ? `Test a new title on ${page}` : `Refresh ${page}`;
    case "T6": {
      const issue = String(d.title).charAt(0).toLowerCase() + String(d.title).slice(1);
      const count = Array.isArray(d.pages) ? d.pages.length : 1;
      return count > 1 ? `Fix on ${count} pages: ${issue}` : `Fix on ${page}: ${issue}`;
    }
    case "T7":
      return "Speed up the site for real visitors";
    case "T9":
      return String(d.title);
    case "T8":
      return `Speed up ${page} (slow in a lab test)`;
    case "A1":
      return "Let AI search tools read the site";
    case "A2":
      return `Put the words of ${page} in its HTML (server-render it)`;
    case "A3":
      return d.hasEntity ? "Link your schema to your official profiles" : "Add business details as schema";
    case "A4":
      return `Answer “${d.prompt}” on the site`;
    case "A5":
      return `Ask to be added to the page on ${hostOf(String(d.url))}`;
    case "A6":
      return `Test a new title on ${page}`;
    case "A7":
      return "Add an llms.txt file (low priority)";
    default:
      return f.why;
  }
}

function gainFor(f: Finding, data: Dataset, period: Period | null): Gain {
  const d = f.data;
  const none = (text = "Can’t be forecast"): Gain => ({ kind: "none", text });
  switch (f.ruleId) {
    case "T1":
      return {
        kind: "forecast",
        low: roundForDisplay(d.gainLow as number),
        high: roundForDisplay(d.gainHigh as number),
        unit: "more clicks a month",
        label: "estimated",
        basis: "Impressions in the last 28 days times the gap between this page’s click rate and your own middle half at that position.",
      };
    case "T2":
      return { kind: "at_stake", what: "Impressions at stake", metric: evidenceMetric(f, "Impressions")! };
    case "T3": {
      const impressions = f.evidence.find((e) => e.what.startsWith("Impressions for"));
      const ads = f.evidence.find((e) => e.what.startsWith("Google Ads search volume"));
      const first = impressions ?? ads;
      if (!first || !("metric" in first)) return none();
      return {
        kind: "at_stake",
        what: impressions ? "Impressions with no matching page" : "Demand",
        metric: first.metric,
        extra: impressions && ads && "metric" in ads ? { what: "Demand", metric: ads.metric } : undefined,
      };
    }
    case "T5":
      return period
        ? {
            kind: "at_stake",
            what: "Clicks lost against a year earlier",
            metric: metric(d.lost as number, "clicks a month", "measured", "search_console", period),
          }
        : none();
    case "A4":
    case "A5": {
      const e = f.evidence[0];
      return "metric" in e ? { kind: "at_stake", what: e.what, metric: e.metric } : none();
    }
    case "A6":
      return none("Information only: Seofonic doesn’t promise a fix for this");
    default:
      return none();
  }
}

function evidenceMetric(f: Finding, what: string): Metric | null {
  const e = f.evidence.find((x) => x.what === what);
  return e && "metric" in e ? e.metric : null;
}

function stakeShareFor(f: Finding, data: Dataset, period: Period | null): number {
  const site = period ? [...pageTotals(data.queryDays, period).values()] : [];
  const clicks = site.reduce((s, t) => s + t.clicks, 0);
  const impressions = site.reduce((s, t) => s + t.impressions, 0);
  const answers = data.answers.filter((a) => a.ok).length;
  const d = f.data;
  switch (f.ruleId) {
    case "T1":
    case "T2":
    case "T3":
    case "T4":
      return impressions ? Math.min(1, ((d.impressions as number) ?? 0) / impressions) : 0;
    case "T5":
      return clicks ? Math.min(1, (d.lost as number) / clicks) : 0;
    case "A4":
      return answers ? (d.answers as number) / answers : 0;
    case "A5":
      return answers ? (d.cited as number) / answers : 0;
    case "T6":
    case "T9": {
      if (!f.subject.page || !impressions) return 0;
      const urls = (Array.isArray(d.pages) ? (d.pages as string[]) : [f.subject.page]).map(pathOf);
      const earned = [...pageTotals(data.queryDays, period!)]
        .filter(([p]) => urls.includes(pathOf(p)))
        .reduce((sum, [, t]) => sum + t.impressions, 0);
      return Math.min(1, earned / impressions);
    }
    default:
      // Site-wide fixes (crawler access, schema, speed, llms.txt) touch every page and answer.
      return 1;
  }
}

/** Why a fix is a high-risk change to the site, or undefined when it isn't one. */
export function highRiskOf(actionType: string, issueId?: string): string | undefined {
  if (actionType === "allow_ai_crawlers" || issueId === "iss-ai-crawlers") return "It changes your robots rules.";
  if (actionType === "merge_pages") return "It usually means a redirect or a canonical tag.";
  if (issueId === "iss-canonical" || issueId === "xp-canonical-targets") return "It changes a canonical tag.";
  if (issueId === "xp-dup-content") return "It usually means a redirect or a canonical tag.";
  if (issueId === "xp-hreflang") return "It changes which page search engines show for each language or country.";
  if (issueId === "iss-indexability") return "It changes whether search engines may list a page.";
  return undefined;
}

/** Turns findings into recommendations, before ordering. */
export function buildRecommendations(
  findings: Finding[],
  rules: Rule[],
  data: Dataset,
  window: Period | null,
  today: string,
): Recommendation[] {
  const byRule = new Map(rules.map((r) => [r.id, r]));
  const recs = findings.map((f): Recommendation => {
    const rule = byRule.get(f.ruleId)!;
    const effort = f.ruleId === "T6" || f.ruleId === "T9" ? effortFromIssue(f.data.effort) : rule.action.effort;
    const gainPeriod =
      f.ruleId === "T5" && window ? { from: window.from, to: window.to } : window;
    return {
      id: "rec-" + f.id,
      findingId: f.id,
      ruleId: f.ruleId,
      ruleVersion: f.ruleVersion,
      ruleName: rule.name,
      actionType: rule.action.type,
      title: titleFor(f, data),
      why: f.why,
      evidence: f.evidence,
      draft: null,
      gain: gainFor(f, data, gainPeriod),
      confidence: confidenceOf(f),
      effort,
      severity: f.severity,
      blocker: f.ruleId === "A1" || f.ruleId === "A2" || (f.ruleId === "T6" && f.severity === "critical"),
      owner: "You",
      fixBy: addDays(today, DAYS_TO_FIX[f.severity]),
      checkAfter: rule.checkAfter,
      page: f.subject.page,
      query: f.subject.query,
      status: "open",
      stakeShare: stakeShareFor(f, data, window),
      ...withHighRisk(rule.action.type, f.data.issueId as string | undefined),
    };
  });
  return mergeOverlaps(recs, findings);
}

function withHighRisk(actionType: string, issueId?: string) {
  const reason = highRiskOf(actionType, issueId);
  return reason ? { highRisk: reason } : {};
}

/** A title or description problem on a page that T1 already covers joins T1's action. */
function mergeOverlaps(recs: Recommendation[], findings: Finding[]): Recommendation[] {
  // Only a problem found on that one page joins T1; a problem on several pages stays its own job.
  const issueOf = new Map(
    findings.map((f) => [f.id, ((f.data.pages as string[] | undefined)?.length ?? 1) === 1 ? (f.data.issueId as string | undefined) : undefined]),
  );
  const t1Pages = new Map(
    recs.filter((r) => r.ruleId === "T1" && r.page).map((r) => [pathOf(r.page!), r]),
  );
  return recs.filter((r) => {
    if (r.ruleId !== "T6" || !r.page) return true;
    const t1 = t1Pages.get(pathOf(r.page));
    const issue = issueOf.get(r.findingId);
    if (!t1 || (issue !== "iss-title" && issue !== "iss-meta-desc")) return true;
    t1.evidence.push(...r.evidence);
    return false;
  });
}

/**
 * Orders the list: blockers first, then actions with a forecast by the low
 * end of the gain per unit of effort, then the rest by severity and by the
 * share of traffic or answers at stake per unit of effort. Low-confidence
 * items go to "Worth a look".
 */
export function prioritise(recs: Recommendation[]): { main: Recommendation[]; worthALook: Recommendation[] } {
  const group = (r: Recommendation) => (r.blocker ? 0 : r.gain.kind === "forecast" ? 1 : 2);
  const key = (r: Recommendation) =>
    r.gain.kind === "forecast" ? r.gain.low / EFFORT_WEIGHT[r.effort] : r.stakeShare / EFFORT_WEIGHT[r.effort];
  const sorted = [...recs].sort(
    (a, b) =>
      group(a) - group(b) ||
      (group(a) === 1 ? 0 : SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]) ||
      (group(a) === 0 ? EFFORT_WEIGHT[a.effort] - EFFORT_WEIGHT[b.effort] : key(b) - key(a)) ||
      a.id.localeCompare(b.id),
  );
  return {
    main: sorted.filter((r) => r.confidence !== "low"),
    worthALook: sorted.filter((r) => r.confidence === "low"),
  };
}
