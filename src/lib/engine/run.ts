/**
 * The whole pipeline for one site: collect (done by the caller), normalise,
 * score, detect, recommend, prioritise and verify. Same data in, same list
 * out: nothing here calls an AI model except to write drafts.
 */
import { buildCurve, type BandId, type CurveBand } from "./ctrCurve";
import { addDrafts, type Writer } from "./drafts";
import type { Period } from "./metric";
import type { Dataset, Finding, RuleRun, SourceState } from "./model";
import { buildRecommendations, prioritise, type Recommendation } from "./recommend";
import { AI_RULES } from "./rules/ai";
import type { Rule, RuleContext } from "./rules/rule";
import { TRADITIONAL_RULES } from "./rules/traditional";
import { computeScores, type Scores } from "./scores";
import { lastFinalDay, pageTotals, pairs, window28, type Pair, type Totals } from "./searchData";
import { takeBaseline, verify } from "./verify";

export const ENGINE_VERSION = 1;
export const RULES: Rule[] = [...TRADITIONAL_RULES, ...AI_RULES];

export interface Analysis {
  engineVersion: number;
  ranAt: string;
  asOf: string;
  /** The 28 days the search figures cover, or null without Search Console. */
  window: Period | null;
  sources: SourceState[];
  scores: Scores;
  curve: Record<BandId, CurveBand> | null;
  ruleRuns: RuleRun[];
  findings: Finding[];
  /** Ranked actions, highest first. */
  actions: Recommendation[];
  /** Low-confidence items, shown apart from the main list. */
  worthALook: Recommendation[];
  /** Actions the user marked done or dismissed, with their checks. */
  closed: Recommendation[];
  /**
   * Measured Search Console figures for the window, for the Performance
   * page: the top searches and pages by impressions. Absent without Search
   * Console, and on analyses saved before this was added.
   */
  searchProperty?: string;
  // Display only. Never used by scores, actions or discovery.
  previousSearch?: { window: Period; search: NonNullable<Analysis["search"]> };
  search?: { depth?: ReturnType<typeof searchDepth>; queries: Pair[]; pages: (Totals & { page: string })[] };
}

const TOP_ROWS = 50;

// Group before truncating the table. Missing observations never imply a lost rank.
function searchDepth(sorted: Pair[]) {
  return [10, 30, null].map((end, i) => {
    const start = [0, 10, 30][i];
    const matches = sorted.filter(({ position }) =>
      position !== null && position > start && (end === null || position <= end));
    return {
      label: ["1–10", "Over 10 to 30", "Over 30"][i],
      count: matches.length,
      clicks: matches.reduce((sum, r) => sum + r.clicks, 0),
      impressions: matches.reduce((sum, r) => sum + r.impressions, 0),
      rows: matches.slice(0, TOP_ROWS),
    };
  });
}

/** The top searches and pages in the window, by impressions. */
export function topSearch(data: Dataset, window: Period | null): Analysis["search"] {
  if (!window) return undefined;
  const sorted = pairs(data.queryDays, window).sort((a, b) => b.impressions - a.impressions);
  const queries = sorted.slice(0, TOP_ROWS);
  const pages = [...pageTotals(data.queryDays, window)]
    .map(([page, t]) => ({ page, ...t }))
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, TOP_ROWS);
  return queries.length || pages.length ? { queries, pages, depth: searchDepth(sorted) } : undefined;
}

export function contextFor(data: Dataset): RuleContext {
  const end = lastFinalDay(data.queryDays, data.asOf);
  const window = end ? window28(end) : null;
  const list = window ? pairs(data.queryDays, window) : [];
  return { data, end, window, pairs: list, curve: window ? buildCurve(list) : null };
}

export interface AnalyseOptions {
  /** Today's date, YYYY-MM-DD. */
  today: string;
  /** Writes AI drafts; null when no AI key is set. */
  writer?: Writer | null;
  /** The last analysis, so statuses, baselines and checks carry over. */
  previous?: Analysis | null;
}

export async function analyse(data: Dataset, opts: AnalyseOptions): Promise<Analysis> {
  const ctx = contextFor(data);
  const ruleRuns: RuleRun[] = [];
  const findings: Finding[] = [];
  for (const rule of RULES) {
    const result = rule.run(ctx);
    ruleRuns.push({
      ruleId: rule.id,
      ruleVersion: rule.version,
      name: rule.name,
      status: result.status,
      findings: result.status === "ran" ? result.findings.length : 0,
      reason: result.status === "not_enough_data" ? result.reason : undefined,
    });
    if (result.status === "ran") findings.push(...result.findings);
  }

  const fresh = buildRecommendations(findings, RULES, data, ctx.window, opts.today);
  const before = new Map(
    [...(opts.previous?.actions ?? []), ...(opts.previous?.worthALook ?? []), ...(opts.previous?.closed ?? [])].map(
      (r) => [r.id, r],
    ),
  );
  const freshIds = new Set(fresh.map((r) => r.id));
  const rulesById = new Map(RULES.map((r) => [r.id, r]));

  // Keep what the user decided. Done actions stay done even when the finding is gone.
  const carried = fresh.map((r) => {
    const old = before.get(r.id);
    return old && old.status !== "open"
      ? { ...r, status: old.status, doneAt: old.doneAt, baseline: old.baseline, fixBy: old.fixBy, owner: old.owner }
      : old
        ? { ...r, fixBy: old.fixBy, owner: old.owner }
        : r;
  });
  const closedOnly = [...before.values()].filter((r) => r.status !== "open" && !freshIds.has(r.id));
  const closed = [...carried.filter((r) => r.status !== "open"), ...closedOnly].map((r) =>
    r.status === "done" ? { ...r, check: verify(r, data, ctx, rulesById.get(r.ruleId), opts.today) } : r,
  );

  const open = await addDrafts(
    carried.filter((r) => r.status === "open"),
    data,
    opts.writer ?? null,
  );
  const { main, worthALook } = prioritise(open);

  const previous = opts.previous;
  const previousSearch = !ctx.window && data.searchProperty && previous?.searchProperty === data.searchProperty
    && data.sources.some(s => s.source === "search_console" && s.status === "error")
    ? previous.search && previous.window ? { search: previous.search, window: previous.window } : previous.previousSearch
    : undefined;
  return {
    searchProperty: data.searchProperty,
    previousSearch,
    engineVersion: ENGINE_VERSION,
    ranAt: new Date().toISOString(),
    asOf: data.asOf,
    window: ctx.window,
    sources: data.sources,
    scores: computeScores(data, ctx.end),
    curve: ctx.curve,
    ruleRuns,
    findings,
    actions: main,
    worthALook,
    closed,
    search: topSearch(data, ctx.window),
  };
}

/** Marks an action done and records its baseline, or dismisses it. */
export function markAction(
  analysis: Analysis,
  data: Dataset,
  id: string,
  status: "done" | "dismissed" | "open",
  today: string,
): Analysis {
  const ctx = contextFor(data);
  const all = [...analysis.actions, ...analysis.worthALook, ...analysis.closed];
  const rec = all.find((r) => r.id === id);
  if (!rec) return analysis;
  const updated: Recommendation =
    status === "done"
      ? { ...rec, status, doneAt: today, baseline: takeBaseline(rec, data, ctx.end), check: undefined }
      : status === "dismissed"
        ? { ...rec, status, doneAt: today, check: undefined }
        : { ...rec, status, doneAt: undefined, baseline: undefined, check: undefined };
  const rest = all.filter((r) => r.id !== id);
  const open = [...rest.filter((r) => r.status === "open"), ...(updated.status === "open" ? [updated] : [])];
  const { main, worthALook } = prioritise(open);
  return {
    ...analysis,
    actions: main,
    worthALook,
    closed: [...rest.filter((r) => r.status !== "open"), ...(updated.status !== "open" ? [updated] : [])],
  };
}

/** Changes who owns an action and when it is due. Nothing else moves. */
export function assignAction(analysis: Analysis, id: string, change: { owner?: string; fixBy?: string }): Analysis {
  const update = (list: Recommendation[]) =>
    list.map((r) =>
      r.id === id
        ? { ...r, ...(change.owner !== undefined ? { owner: change.owner } : {}), ...(change.fixBy ? { fixBy: change.fixBy } : {}) }
        : r,
    );
  return { ...analysis, actions: update(analysis.actions), worthALook: update(analysis.worthALook), closed: update(analysis.closed) };
}
