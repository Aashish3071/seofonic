/**
 * Keyword groups and page matching.
 *
 * Saved keywords are put into topic groups by the words they share, the same
 * way the analysis groups Search Console queries: a phrase joins a group when
 * it shares at least half its words with the group's first phrase, or when
 * one of the two phrases holds all the other's words. Nothing here guesses a
 * figure: monthly searches are only added up where a source gave them, and
 * the group says how many of its phrases have one.
 *
 * Each group is then matched to the page that should rank for it, from three
 * kinds of evidence, strongest first:
 *   1. "user": the user picked the page (or said no page covers it yet).
 *   2. "search_console": Google showed this page for the group's searches,
 *      measured in Search Console.
 *   3. "words": Seofonic's suggestion from the page's title, main heading,
 *      web address and headings. Shown as a suggestion until confirmed.
 */
import type { AuditReport, KeywordRecord, WorkspaceState } from "@/lib/types";
import { contentWords, coverage, jaccard, pathOf } from "@/lib/engine/text";
import { phraseKey } from "@/lib/seo/keywords";

/** Share of the group's main words a page needs in its title, main heading or address. */
export const MATCH_MIN = 0.5;
/** A second page with at least this share of the group's impressions is called out. */
const SHARED_SHARE = 0.2;

export type MatchSource = "user" | "search_console" | "words";

export interface PageMatch {
  url: string;
  source: MatchSource;
  /** Plain words on why this page, e.g. "title and web address". */
  why: string;
  /** For search_console: impressions on this page for the group's searches. */
  impressions?: number;
}

export interface KeywordGroup {
  /** Stable for the same phrases: the group's first phrase, normalised. */
  id: string;
  /** The phrase that names the topic. */
  name: string;
  /** Words most of the group's phrases share. */
  mainWords: string[];
  keywords: KeywordRecord[];
  /** Sum of the monthly searches a source gave; null when none has one. */
  knownSearches: number | null;
  /** How many of the group's phrases have a monthly searches figure. */
  withSearches: number;
  intent: KeywordRecord["intent"];
  /** The page that should rank for the group, or null when none is known. */
  page: PageMatch | null;
  /** True when the user said that no page covers this topic yet. */
  userSaidNoPage: boolean;
  /** The word-based suggestion when a stronger source picked another page. */
  suggestion: PageMatch | null;
  /** Other pages of the site that Google showed for this group's searches. */
  otherGooglePages: { url: string; impressions: number }[];
}

interface SearchPair {
  query: string;
  page: string;
  impressions: number;
}

function joins(words: string[], seed: string[]) {
  if (!words.length || !seed.length) return false;
  return jaccard(words, seed) >= 0.5 || coverage(seed, words) === 1 || coverage(words, seed) === 1;
}

function searches(k: KeywordRecord) {
  return typeof k.avgMonthlySearches === "number" ? k.avgMonthlySearches : -1;
}

/** Words used by at least half the phrases, in the order the naming phrase uses them. */
function mainWordsOf(list: KeywordRecord[], name: string) {
  const count = new Map<string, number>();
  for (const k of list) for (const w of new Set(contentWords(k.keyword))) count.set(w, (count.get(w) ?? 0) + 1);
  const shared = [...count].filter(([, n]) => n >= list.length / 2).map(([w]) => w);
  const order = contentWords(name);
  return shared.sort((a, b) => {
    const i = order.indexOf(a);
    const j = order.indexOf(b);
    return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b);
  });
}

/** The shortest phrase that holds all the main words, else the first phrase. */
function nameOf(list: KeywordRecord[]) {
  const first = list[0]!.keyword;
  const main = mainWordsOf(list, first);
  const holders = list
    .filter((k) => coverage(main, contentWords(k.keyword)) === 1)
    .sort((a, b) => a.keyword.length - b.keyword.length || a.keyword.localeCompare(b.keyword));
  return (holders[0] ?? list[0]!).keyword.trim();
}

function intentOf(list: KeywordRecord[]): KeywordRecord["intent"] {
  const count = new Map<KeywordRecord["intent"], number>();
  for (const k of list) count.set(k.intent, (count.get(k.intent) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]![0];
}

/** Puts keywords into topic groups. Brand phrases stay in groups of their own kind. */
export function clusterKeywords(keywords: KeywordRecord[]): KeywordRecord[][] {
  const sorted = [...keywords]
    .filter((k) => k.keyword.trim())
    .sort(
      (a, b) =>
        searches(b) - searches(a) ||
        contentWords(a.keyword).length - contentWords(b.keyword).length ||
        a.keyword.localeCompare(b.keyword),
    );
  const groups: { seed: string[]; branded: boolean; list: KeywordRecord[] }[] = [];
  for (const k of sorted) {
    const words = contentWords(k.keyword);
    const home = groups.find((g) => g.branded === k.branded && joins(words, g.seed));
    if (home) home.list.push(k);
    else groups.push({ seed: words, branded: k.branded, list: [k] });
  }
  return groups.map((g) => g.list);
}

function pathWords(url: string) {
  return contentWords(decodeURIComponent(pathOf(url)).replace(/[-_/.]+/g, " "));
}

/** The checked page whose wording best fits the words, with why; null below MATCH_MIN. */
export function matchByWords(words: string[], pages: AuditReport[]): PageMatch | null {
  if (!words.length) return null;
  let best: { page: AuditReport; score: number; why: string[] } | null = null;
  for (const p of pages) {
    const places: [string, string[], number][] = [
      ["title", contentWords(p.pageSummary.title), 3],
      ["main heading", contentWords(p.signals?.h1 ?? ""), 3],
      ["web address", pathWords(p.url), 2],
      ["headings", contentWords((p.signals?.headings ?? []).join(" ")), 1],
      ["description", contentWords(p.pageSummary.metaDescription ?? ""), 1],
    ];
    const prominent = coverage(words, [...places[0][1], ...places[1][1], ...places[2][1]]);
    if (prominent < MATCH_MIN) continue;
    let score = 0;
    const why: string[] = [];
    for (const [label, list, weight] of places) {
      const c = coverage(words, list);
      score += c * weight;
      if (c >= MATCH_MIN && why.length < 3) why.push(label);
    }
    // Shorter addresses win a tie: a topic page over a post that mentions it.
    score -= pathOf(p.url).split("/").filter(Boolean).length * 0.01;
    if (!best || score > best.score) best = { page: p, score, why };
  }
  if (!best) return null;
  return { url: best.page.url, source: "words", why: best.why.length ? best.why.join(", ") : "page wording" };
}

/** Impressions per page for the group's own searches, measured in Search Console. */
function googlePages(list: KeywordRecord[], pairs: SearchPair[]) {
  const mine = new Set(list.map((k) => phraseKey(k.keyword)));
  const perPage = new Map<string, number>();
  for (const r of pairs) {
    if (!mine.has(phraseKey(r.query))) continue;
    perPage.set(r.page, (perPage.get(r.page) ?? 0) + r.impressions);
  }
  return [...perPage]
    .map(([url, impressions]) => ({ url, impressions }))
    .filter((p) => p.impressions > 0)
    .sort((a, b) => b.impressions - a.impressions || a.url.localeCompare(b.url));
}

function samePage(a: string, b: string) {
  return pathOf(a).replace(/\/$/, "") === pathOf(b).replace(/\/$/, "");
}

/** Builds the groups shown in Keywords, largest known demand first. */
export function buildGroups(
  keywords: KeywordRecord[],
  pages: AuditReport[],
  pairs: SearchPair[] = [],
): KeywordGroup[] {
  const usable = pages.filter((p) => !p.signals?.noindex);
  return clusterKeywords(keywords)
    .map((list) => {
      const name = nameOf(list);
      const main = mainWordsOf(list, name);
      const known = list.filter((k) => typeof k.avgMonthlySearches === "number");
      const chosen = list
        .filter((k) => k.pageChoice)
        .sort((a, b) => b.pageChoice!.at.localeCompare(a.pageChoice!.at))[0]?.pageChoice;
      const google = googlePages(list, pairs);
      const total = google.reduce((s, p) => s + p.impressions, 0);
      const fromGsc = list.find((k) => k.mappedUrl && k.source === "gsc");
      const words = matchByWords(main.length ? main : contentWords(name), usable);

      let page: PageMatch | null = null;
      if (chosen) {
        page = chosen.url ? { url: chosen.url, source: "user", why: "you picked this page" } : null;
      } else if (google[0]) {
        page = {
          url: google[0].url,
          source: "search_console",
          why: "Google showed this page for these searches",
          impressions: google[0].impressions,
        };
      } else if (fromGsc?.mappedUrl) {
        page = { url: fromGsc.mappedUrl, source: "search_console", why: "Google showed this page for these searches" };
      } else if (words) {
        page = words;
      }
      const otherGooglePages = google
        .filter((p) => !page || !samePage(p.url, page.url))
        .filter((p) => total > 0 && p.impressions / total >= SHARED_SHARE);
      return {
        id: phraseKey(list[0]!.keyword),
        name,
        mainWords: main,
        keywords: list,
        knownSearches: known.length ? known.reduce((s, k) => s + (k.avgMonthlySearches as number), 0) : null,
        withSearches: known.length,
        intent: intentOf(list),
        page,
        userSaidNoPage: !!chosen && !chosen.url,
        suggestion: words && page && page.source !== "words" && !samePage(words.url, page.url) ? words : null,
        otherGooglePages,
      } satisfies KeywordGroup;
    })
    .sort(
      (a, b) =>
        (b.knownSearches ?? -1) - (a.knownSearches ?? -1) ||
        b.keywords.length - a.keywords.length ||
        a.name.localeCompare(b.name),
    );
}

/** Groups for a workspace, from its saved keywords, checked pages and Search Console rows. */
export function groupsFor(state: WorkspaceState, pages: AuditReport[]): KeywordGroup[] {
  const search = state.analysis?.search;
  const pairs = [...(search?.queries ?? []), ...(search?.depth?.flatMap((b) => b.rows) ?? [])];
  const seen = new Set<string>();
  const unique = pairs.filter((r) => {
    const key = r.query + "\u0000" + r.page;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return buildGroups(state.keywords ?? [], pages, unique);
}
