/**
 * PRD FR-006, limited: compare a competitor's public pages with this
 * website's checked pages.
 *
 * Everything here is counted from pages Seofonic read: page topics from each
 * page's main heading or title, which of those topics this website also has a
 * page on, schema types, and the same structure measures for both sites. The
 * rules are fixed, so the same pages always give the same result. Nothing is
 * estimated: a measure that couldn't be read is null and shows as unknown.
 */
import type {
  AuditReport,
  Competitor,
  CompetitorComparison,
  CompetitorPage,
  SiteStructure,
  WorkspaceState,
} from "@/lib/types";
import { reviewAnswer } from "@/lib/answers";
import { contentWords, coverage, hostOf, sameSite } from "@/lib/engine/text";

/** Most competitors one website can track. */
export const COMPETITOR_LIMIT = 5;
/** Most pages one competitor check reads, home page included. */
export const COMPETITOR_PAGE_LIMIT = 15;
/** An own page whose title and headings have this share of a topic's words covers it. */
export const COVERED = 0.75;

/** Words that make a page a utility page (Contact, Privacy) rather than a topic. */
const UTILITY = new Set(
  (
    "home homepage contact contacts us about privacy policy terms term service condition conditions cookie cookies " +
    "login log sign signin signup register registration cart basket checkout account accounts blog news careers " +
    "career job jobs sitemap search page found thank thanks welcome legal disclaimer imprint 404 error"
  ).split(" "),
);

/** The words of a brand or domain, so "Acme Plumbing" and "acmeplumbing.co.uk" don't count as topic words. */
export function brandWords(name: string, domain: string): Set<string> {
  const label = hostOf(domain).split(".")[0] ?? "";
  return new Set([...contentWords(name), ...contentWords(label.replace(/-/g, " ")), label]);
}

const SEPARATOR = /\s+[|–—·•:]\s+|\s+-\s+/;

/**
 * What a page is about: its main heading, or else the part of its title that
 * isn't the brand. Empty for utility pages and pages with no words left.
 */
export function pageTopic(page: Pick<AuditReport, "pageSummary" | "signals">, brand: Set<string>): string {
  const words = (text: string) => contentWords(text).filter((w) => !brand.has(w));
  const title = page.pageSummary.title ?? "";
  const segments = title.split(SEPARATOR).map((s) => s.trim()).filter(Boolean);
  const bestSegment = [...segments].sort((a, b) => words(b).length - words(a).length)[0] ?? "";
  for (const candidate of [page.signals?.h1 ?? "", bestSegment]) {
    const text = candidate.replace(/\s+/g, " ").trim();
    const w = words(text);
    if (!w.length) continue;
    if (w.every((x) => UTILITY.has(x))) return "";
    return text.slice(0, 120);
  }
  return "";
}

/** The words of an own page that can cover a topic: title, main heading and other headings. */
function pageWords(page: AuditReport): string[] {
  return contentWords(
    [page.pageSummary.title, page.signals?.h1 ?? "", ...(page.signals?.headings ?? [])].join(" "),
  );
}

/** The own page that covers a topic, or null. Undefined when no own page was checked. */
export function coveringPage(topic: string, brand: Set<string>, own: AuditReport[]): string | null | undefined {
  if (!own.length) return undefined;
  const words = contentWords(topic).filter((w) => !brand.has(w));
  if (!words.length) return null;
  const hit = own.find((p) => coverage(words, pageWords(p)) >= COVERED);
  return hit ? hit.url : null;
}

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const share = (n: number, of: number) => (of ? Math.round((100 * n) / of) : null);

/** The same structure measures for any set of checked pages. */
export function structureOf(pages: AuditReport[]): SiteStructure {
  const withSignals = pages.filter((p) => p.signals);
  const home = pages[0];
  return {
    pages: pages.length,
    medianWords: median(pages.map((p) => p.pageSummary.wordCount)),
    withSchema: share(pages.filter((p) => p.pageSummary.hasSchema).length, pages.length),
    withMetaDescription: share(pages.filter((p) => p.pageSummary.metaDescription.trim()).length, pages.length),
    withOneH1: share(pages.filter((p) => p.pageSummary.h1Count === 1).length, pages.length),
    readableWithoutJs: withSignals.length
      ? share(withSignals.filter((p) => p.signals!.readableWithoutJs).length, withSignals.length)
      : null,
    medianInternalLinks: median(pages.map((p) => p.pageSummary.internalLinks)),
    llmsTxt: home?.signals?.llmsTxt ?? "unknown",
    schemaTypes: [...new Set(withSignals.flatMap((p) => p.signals!.schemaTypes))].sort(),
  };
}

const topicKey = (topic: string, brand: Set<string>) =>
  [...new Set(contentWords(topic).filter((w) => !brand.has(w)))].sort().join(" ");

/**
 * Compares a competitor's checked pages with this website's. `own` are the
 * pages of this website's latest check; empty when it has none, and then
 * coverage and overlap stay unknown.
 */
export function compareSites(
  competitor: Pick<Competitor, "name" | "domain">,
  theirs: AuditReport[],
  own: AuditReport[],
  meta: { checkedAt: string; startUrl: string; pagesFound: number; pagesSkipped: number },
): CompetitorComparison {
  const brand = brandWords(competitor.name, competitor.domain);
  const seen = new Set<string>();
  const pages: CompetitorPage[] = theirs.map((p) => {
    let topic = pageTopic(p, brand);
    const key = topic && topicKey(topic, brand);
    // The same topic on two pages counts once, on the first page.
    if (key && seen.has(key)) topic = "";
    if (key) seen.add(key);
    const by = topic ? coveringPage(topic, brand, own) : undefined;
    return {
      url: p.url,
      title: p.pageSummary.title,
      topic,
      words: p.pageSummary.wordCount,
      schemaTypes: p.signals?.schemaTypes ?? [],
      covered: !topic || by === undefined ? null : by !== null,
      ...(by ? { coveredBy: by } : {}),
    };
  });
  const topical = pages.filter((p) => p.topic);
  const shared = own.length ? topical.filter((p) => p.covered).length : null;
  const you = own.length ? structureOf(own) : null;
  const them = structureOf(theirs);
  return {
    checkedAt: meta.checkedAt,
    status: "done",
    startUrl: meta.startUrl,
    pagesFound: meta.pagesFound,
    pagesSkipped: meta.pagesSkipped,
    pages,
    topics: { theirs: topical.length, shared },
    overlapPercent: shared === null || !topical.length ? null : Math.round((100 * shared) / topical.length),
    them,
    you,
    schemaTheyHave: you ? them.schemaTypes.filter((t) => !you.schemaTypes.includes(t)) : [],
  };
}

/** A failed check, kept so the tab says what happened instead of showing old figures as new. */
export function failedComparison(message: string, checkedAt = new Date().toISOString()): CompetitorComparison {
  return {
    checkedAt,
    status: "failed",
    message,
    pages: [],
    topics: { theirs: 0, shared: null },
    overlapPercent: null,
    them: structureOf([]),
    you: null,
    schemaTheyHave: [],
  };
}

/**
 * How often AI answers already stored in the workspace name or cite this
 * competitor, next to the same counts for this website. Only answers that
 * completed count. Null when there are none.
 */
export function aiPresence(state: Pick<WorkspaceState, "scans" | "aiAnswers" | "organizationName" | "websiteDomain">, c: Pick<Competitor, "name" | "domain">) {
  const answers: { text: string; urls: string[]; mentioned: boolean; cited: boolean }[] = [];
  for (const scan of state.scans ?? [])
    for (const row of scan.rows)
      answers.push({ text: row.text, urls: row.citations.map((x) => x.url), mentioned: row.mentioned, cited: row.cited });
  for (const a of state.aiAnswers ?? [])
    if (a.ok) answers.push({ text: a.text, urls: a.citedUrls, mentioned: a.mentioned, cited: a.siteCited });
  if (!answers.length) return null;
  const names = [...new Set([c.name, hostOf(c.domain)].filter(Boolean))];
  return {
    answers: answers.length,
    mentioned: answers.filter((a) => names.some((n) => reviewAnswer(a.text, n, c.domain).mentions > 0)).length,
    cited: answers.filter((a) => a.urls.some((u) => sameSite(u, c.domain))).length,
    youMentioned: answers.filter((a) => a.mentioned).length,
    youCited: answers.filter((a) => a.cited).length,
  };
}

/** A competitor record saved by this version, as opposed to the sample rows of the first version. */
export function isCompetitor(value: unknown): value is Competitor {
  const c = value as Competitor;
  return (
    !!c &&
    typeof c === "object" &&
    typeof c.id === "string" &&
    typeof c.domain === "string" &&
    typeof c.name === "string" &&
    typeof c.addedAt === "string" &&
    (c.source === "user" || c.source === "serp_check") &&
    (c.type === "business" || c.type === "serp")
  );
}

/**
 * A competitor's website as a host name, or an error in plain words. Takes
 * "rival.com", "www.rival.com" or a full address.
 */
export function competitorDomain(input: string, ownDomain: string): { domain: string } | { error: string } {
  const raw = input.trim();
  if (!raw) return { error: "Enter the competitor’s website, such as rival.com." };
  const domain = hostOf(raw);
  if (!domain || !domain.includes(".") || /^[\d.]+$/.test(domain) || domain.includes(":") || domain === "localhost")
    return { error: "That doesn’t look like a website address. Enter one such as rival.com." };
  if (sameSite(domain, ownDomain)) return { error: "That’s your own website." };
  return { domain };
}
