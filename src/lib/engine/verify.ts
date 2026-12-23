/**
 * Stage 7: after a fix, measure again. Seofonic records a baseline when the
 * user marks an action done, waits the rule's window, then compares the page
 * with other pages at the same position that weren't changed. It reports
 * what moved; it never claims the fix caused it.
 */
import { metric, type Period } from "./metric";
import type { Dataset } from "./model";
import type { Baseline, CheckResult, Recommendation } from "./recommend";
import type { Rule, RuleContext } from "./rules/rule";
import { bandFor } from "./ctrCurve";
import { pairs, window28, type Pair } from "./searchData";
import { addDays, daysBetween } from "./stats";
import { pathOf } from "./text";

/** Rules measured by click rate on one query and page. */
const CTR_RULES = new Set(["T1", "A6"]);
/** Rules measured by clicks to one page. */
const CLICK_RULES = new Set(["T2", "T5"]);
/** Rules checked by crawling the page again. */
const CRAWL_RULES = new Set(["T6", "T9", "A1", "A2", "A3", "A7"]);
/** A change smaller than this, after removing the control's move, counts as no change. */
export const MIN_CTR_CHANGE = 0.005;
export const MIN_CLICK_CHANGE = 0.1;

const pairFor = (list: Pair[], rec: Recommendation) =>
  list.find((p) => p.query === rec.query && pathOf(p.page) === pathOf(rec.page ?? ""));

const pageClicks = (list: Pair[], page: string) =>
  list.filter((p) => pathOf(p.page) === pathOf(page)).reduce((s, p) => s + p.clicks, 0);

/** Other non-branded pairs in the same position band, on other pages. */
function control(list: Pair[], rec: Recommendation, position: number | null): number | null {
  const band = position === null ? null : bandFor(position);
  if (!band) return null;
  const others = list.filter(
    (p) => !p.branded && p.impressions >= 20 && pathOf(p.page) !== pathOf(rec.page ?? "") && p.position !== null && bandFor(p.position) === band,
  );
  const impressions = others.reduce((s, p) => s + p.impressions, 0);
  return impressions >= 200 ? others.reduce((s, p) => s + p.clicks, 0) / impressions : null;
}

/** Called when the user marks an action done. */
export function takeBaseline(rec: Recommendation, data: Dataset, end: string | null): Baseline {
  if (!end) return { metric: "none", value: null, period: null, controlValue: null };
  const period = window28(end);
  const list = pairs(data.queryDays, period);
  if (CTR_RULES.has(rec.ruleId) && rec.query) {
    const p = pairFor(list, rec);
    return { metric: "ctr", value: p?.ctr ?? null, period, controlValue: control(list, rec, p?.position ?? null) };
  }
  if (CLICK_RULES.has(rec.ruleId) && rec.page)
    return { metric: "clicks", value: pageClicks(list, rec.page), period, controlValue: null };
  return { metric: CRAWL_RULES.has(rec.ruleId) ? "crawl" : "none", value: null, period: null, controlValue: null };
}

function ctrCheck(rec: Recommendation, data: Dataset, end: string, today: string): CheckResult {
  const b = rec.baseline!;
  const after: Period = window28(end);
  if (after.from <= rec.doneAt!)
    return waiting(rec, today);
  const list = pairs(data.queryDays, after);
  const p = pairFor(list, rec);
  if (b.value === null || !p || p.ctr === null || p.impressions < 200)
    return { status: "not_enough_data", summary: "Not enough searches since the change to tell.", checkedAt: today };
  const controlAfter = control(list, rec, p.position);
  const controlMove = b.controlValue !== null && controlAfter !== null ? controlAfter - b.controlValue : 0;
  const change = p.ctr - b.value - controlMove;
  const status = change >= MIN_CTR_CHANGE ? "improved" : change <= -MIN_CTR_CHANGE ? "worse" : "no_change";
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  const controlText =
    b.controlValue !== null && controlAfter !== null
      ? ` Similar pages you didn’t change moved ${(Math.abs(controlMove) * 100).toFixed(1)} points.`
      : "";
  return {
    status,
    summary: `Click rate went from ${pct(b.value)} to ${pct(p.ctr)}; position ${p.position?.toFixed(1)}.${controlText} This shows what changed, not proof the change caused it.`,
    checkedAt: today,
    before: metric(b.value, "%", "measured", "search_console", b.period),
    after: metric(p.ctr, "%", "measured", "search_console", after),
    control:
      b.controlValue !== null && controlAfter !== null
        ? {
            before: metric(b.controlValue, "%", "measured", "search_console", b.period),
            after: metric(controlAfter, "%", "measured", "search_console", after),
          }
        : undefined,
  };
}

function clickCheck(rec: Recommendation, data: Dataset, end: string, today: string): CheckResult {
  const b = rec.baseline!;
  const after = window28(end);
  if (after.from <= rec.doneAt!) return waiting(rec, today);
  const now = pageClicks(pairs(data.queryDays, after), rec.page!);
  if (b.value === null || b.value + now < 50)
    return { status: "not_enough_data", summary: "Not enough clicks to tell.", checkedAt: today };
  const change = b.value ? (now - b.value) / b.value : 1;
  const status = change >= MIN_CLICK_CHANGE ? "improved" : change <= -MIN_CLICK_CHANGE ? "worse" : "no_change";
  return {
    status,
    summary: `Clicks to the page went from ${b.value} to ${now} over 28 days. This shows what changed, not proof the change caused it.`,
    checkedAt: today,
    before: metric(b.value, "clicks", "measured", "search_console", b.period),
    after: metric(now, "clicks", "measured", "search_console", after),
  };
}

function waiting(rec: Recommendation, today: string): CheckResult {
  const due = rec.checkAfter.days ? addDays(rec.doneAt!, rec.checkAfter.days) : null;
  return {
    status: "waiting",
    summary: due ? `Seofonic will measure again from ${due}.` : `Seofonic will check again at the ${rec.checkAfter.label}.`,
    checkedAt: today,
  };
}

/**
 * Re-measures one action marked done. For crawl-based rules, `rerun` is the
 * rule run against fresh data: the finding gone means fixed.
 */
export function verify(
  rec: Recommendation,
  data: Dataset,
  ctx: RuleContext,
  rule: Rule | undefined,
  today: string,
): CheckResult {
  if (rec.status !== "done" || !rec.doneAt) return { status: "waiting", summary: "Not marked done yet.", checkedAt: today };
  const days = rec.checkAfter.days;
  if (days !== null && daysBetween(rec.doneAt, today) < days) return waiting(rec, today);
  if (CRAWL_RULES.has(rec.ruleId) || rec.ruleId === "T7" || rec.ruleId === "T8") {
    if (!rule) return { status: "not_enough_data", summary: "This check no longer exists.", checkedAt: today };
    const result = rule.run(ctx);
    if (result.status !== "ran") return { status: "not_enough_data", summary: result.reason, checkedAt: today };
    const still = result.findings.some((f) => f.id === rec.findingId);
    return still
      ? { status: "still_failing", summary: "The latest check still finds this problem.", checkedAt: today }
      : { status: "fixed", summary: "The latest check no longer finds this problem.", checkedAt: today };
  }
  if (!ctx.end || !rec.baseline || rec.baseline.metric === "none")
    return { status: "not_enough_data", summary: "This action can’t be measured with the data connected.", checkedAt: today };
  if (rec.baseline.metric === "ctr") return ctrCheck(rec, data, ctx.end, today);
  if (rec.baseline.metric === "clicks") return clickCheck(rec, data, ctx.end, today);
  return { status: "not_enough_data", summary: "This action can’t be measured yet.", checkedAt: today };
}
