/**
 * PRD FR-007: the 30-day content plan.
 *
 * Every topic comes from the site's own data, never from a guess: searches
 * where Search Console shows the site with no good page (rule T3), questions
 * AI answers cite competitors for (rule A4), and keywords the user added
 * that no page covers. When none of these exist the plan is empty and says
 * what would fill it.
 */
import { pagesFor } from "@/lib/engine/collect";
import type { Recommendation } from "@/lib/engine/recommend";
import { contentWords, coverage, jaccard } from "@/lib/engine/text";
import { mappedPage } from "@/lib/keywords/engine";
import type { ContentPlan, KeywordRecord, PlanItem, WorkspaceState } from "@/lib/types";

export const PLAN_DAYS = 30;
/** Most articles a plan holds, whatever the account allows. */
export const PLAN_MAX_ITEMS = 12;
/** Two topics this alike are the same article. */
const SAME_TOPIC = 0.5;
/** A page whose title or main heading has this share of a keyword's words already covers it. */
const COVERED = 0.75;

/** YYYY-MM-DD for a date, in UTC. */
export const day = (d: Date) => d.toISOString().slice(0, 10);

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return day(d);
}

/** What a search is after, read from its words. Questions default to informational. */
export function intentOf(text: string): KeywordRecord["intent"] {
  const t = text.toLowerCase();
  if (/\b(buy|price|prices|pricing|cost|costs|hire|book|booking|order|quote|near me|for sale|discount|coupon)\b/.test(t))
    return "transactional";
  if (/\b(best|vs|versus|review|reviews|compare|comparison|alternative|alternatives|top)\b/.test(t)) return "commercial";
  if (/\b(login|log in|sign in|contact|address|phone number|website)\b/.test(t)) return "navigational";
  return "informational";
}

interface Candidate {
  topic: string;
  intent: KeywordRecord["intent"];
  source: PlanItem["source"];
}

function fromAction(rec: Recommendation): Candidate | null {
  const topic = rec.query?.trim();
  if (!topic) return null;
  if (rec.actionType === "create_page")
    return {
      topic,
      intent: intentOf(topic),
      source: { kind: "action", actionId: rec.id, ruleId: rec.ruleId, why: rec.why },
    };
  if (rec.actionType === "answer_question")
    return {
      topic,
      intent: "informational",
      source: { kind: "action", actionId: rec.id, ruleId: rec.ruleId, why: rec.why },
    };
  return null;
}

function keywordWhy(k: KeywordRecord): string {
  const volume =
    typeof k.avgMonthlySearches === "number" &&
    (k.source === "dataforseo" || k.source === "google_ads_explorer" || k.source === "google_ads_keyword_planner")
      ? ` ${k.source === "dataforseo" ? "DataForSEO" : "Google Ads"} estimates ${k.avgMonthlySearches.toLocaleString("en")} searches a month.`
      : "";
  return `“${k.keyword}” is in your keyword list and no page on the site is about it.${volume}`;
}

/** Keywords the user added that no page is mapped to or already covers. */
function uncoveredKeywords(state: WorkspaceState): Candidate[] {
  const pages = pagesFor(state).map((p) =>
    contentWords(`${p.pageSummary.title} ${p.signals?.h1 ?? ""}`),
  );
  return [...state.keywords]
    .filter((k) => !mappedPage(k) && !k.branded && k.keyword.trim())
    .filter((k) => {
      const words = contentWords(k.keyword);
      // When the user said no page covers the topic yet, take their word for it.
      return words.length > 0 && (!!k.pageChoice || !pages.some((p) => coverage(words, p) >= COVERED));
    })
    .sort((a, b) => (b.opportunityScore ?? -1) - (a.opportunityScore ?? -1) || a.keyword.localeCompare(b.keyword))
    .map((k) => ({
      topic: k.keyword.trim(),
      intent: k.intent,
      source: { kind: "keyword", keywordId: k.id, why: keywordWhy(k) },
    }));
}

/** Topics in the order they should be written: ranked actions first, then keywords. */
export function planCandidates(state: WorkspaceState): Candidate[] {
  const actions = [...(state.analysis?.actions ?? []), ...(state.analysis?.worthALook ?? [])]
    .filter((r) => r.status === "open")
    .map(fromAction)
    .filter((c): c is Candidate => !!c);
  return [...actions, ...uncoveredKeywords(state)];
}

/** Articles for the plan: what the account allows a month, within limits. */
export function planSize(state: WorkspaceState): number {
  return Math.max(1, Math.min(PLAN_MAX_ITEMS, state.monthlyArticlesLimit || 4));
}

/** Publish dates spread evenly over the 30 days that start on `from`. */
export function slotDates(from: string, count: number): string[] {
  const gap = Math.max(1, Math.floor(PLAN_DAYS / Math.max(1, count)));
  return Array.from({ length: count }, (_, i) => addDays(from, Math.min(PLAN_DAYS - 1, i * gap)));
}

/**
 * Builds the plan. Items the user started, finished, skipped or added
 * themselves are kept with their dates; untouched planned items are
 * replaced by the current best topics.
 */
export function buildPlan(state: WorkspaceState, now: Date, newId: () => string): ContentPlan {
  const from = addDays(day(now), 1);
  const to = addDays(from, PLAN_DAYS - 1);
  const kept = (state.contentPlan?.items ?? []).filter(
    (i) => i.status !== "planned" || i.source.kind === "user" || !!i.articleId,
  );
  const size = Math.max(planSize(state), kept.filter((i) => i.status !== "skipped").length);
  const taken = kept.map((i) => contentWords(i.topic));
  // Published or drafted articles are covered too.
  for (const a of state.articles) taken.push(contentWords(a.primaryKeyword || a.title));

  const picked: Candidate[] = [];
  const counts = { action: 0, question: 0, keyword: 0 };
  const open = size - kept.filter((i) => i.status !== "skipped").length;
  for (const c of planCandidates(state)) {
    if (picked.length >= open) break;
    const words = contentWords(c.topic);
    if (!words.length || taken.some((t) => jaccard(words, t) >= SAME_TOPIC)) continue;
    taken.push(words);
    picked.push(c);
    if (c.source.kind === "keyword") counts.keyword += 1;
    else if (c.source.kind === "action" && c.source.ruleId === "A4") counts.question += 1;
    else counts.action += 1;
  }

  const used = new Set(kept.map((i) => i.publishDate));
  const free = slotDates(from, size).filter((d) => !used.has(d));
  // When kept items sit on the even slots, use the next free days.
  for (let d = from; free.length < picked.length && d <= to; d = addDays(d, 1))
    if (!used.has(d) && !free.includes(d)) free.push(d);
  free.sort();

  const fresh: PlanItem[] = picked.map((c, i) => ({
    id: newId(),
    topic: c.topic,
    primaryKeyword: c.topic,
    intent: c.intent,
    source: c.source,
    publishDate: free[i] ?? to,
    status: "planned",
  }));

  const basis: string[] = [];
  if (counts.action) basis.push(`${counts.action} from searches where your site shows up without a good page (Search Console)`);
  if (counts.question) basis.push(`${counts.question} from questions AI answers cite competitors for`);
  if (counts.keyword) basis.push(`${counts.keyword} from keywords in your list that no page covers`);
  if (!fresh.length && !kept.length)
    basis.push(
      "Nothing to plan yet. Add keywords on the Keywords tab, or connect Search Console, and Seofonic will plan articles from them.",
    );

  return {
    createdAt: now.toISOString(),
    from,
    to,
    items: [...kept, ...fresh].sort((a, b) => a.publishDate.localeCompare(b.publishDate)),
    basis,
  };
}
