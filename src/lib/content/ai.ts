/**
 * PRD FR-008 and FR-009: briefs and drafts.
 *
 * The parts of a brief Seofonic can build from data (related searches, pages
 * to link to, why the topic is in the plan) are always there. The outline,
 * the search title and description, and the draft are written by an AI
 * model only when an AI key is set, using only the user's own pages and
 * verified profile as facts. Every AI output is checked before it's kept,
 * and nothing is written when no key is set.
 */
import { checkTitleDraft, unsupportedNumbers } from "@/lib/engine/drafts";
import { contentWords, jaccard } from "@/lib/engine/text";
import { aiProvider, generateWithGateway } from "@/lib/llm/gateway";
import type { ArticleBrief, ArticleRecord, KeywordRecord, PlanItem, WorkspaceState } from "@/lib/types";
import { claimsToCheck, factSources, keepOwnLinks, relatedPages, wordCount } from "./articles";

/** Anything that can write: an AI model in production, a stub in tests. */
export interface ContentWriter {
  write(system: string, user: string, maxTokens: number): Promise<{ text: string; provider: string } | null>;
}

const PROVIDER_NAMES: Record<string, string> = { freemodel: "FreeModel", gemini: "Gemini", openai: "OpenAI", anthropic: "Claude" };

/** The name shown beside AI work, with the model when the provider says which. */
export function providerLabel(provider: string, model?: string): string {
  const name = PROVIDER_NAMES[provider] ?? provider;
  return model ? `${name} (${model})` : name;
}

export { AI_KEYS_NOTE } from "./labels";

export function gatewayContentWriter(): ContentWriter | null {
  if (!aiProvider()) return null;
  return {
    async write(system, user, maxTokens) {
      const res = await generateWithGateway({ systemPrompt: system, userPrompt: user, maxTokens, timeoutMs: 45_000 });
      if (!res || res.provider === "local-deterministic") return null;
      return { text: res.text, provider: providerLabel(res.provider, res.model) };
    },
  };
}

const NEED: Record<KeywordRecord["intent"], (t: string) => string> = {
  informational: (t) => `Wants a clear, complete answer to “${t}”.`,
  commercial: (t) => `Is comparing options for “${t}” before choosing.`,
  transactional: (t) => `Is ready to buy or book: “${t}”.`,
  navigational: (t) => `Is looking for a specific page: “${t}”.`,
};

/** Related searches from Search Console, the action's own group and the keyword list. */
function relatedSearches(state: WorkspaceState, topic: string, source?: PlanItem["source"]): string[] {
  const words = contentWords(topic);
  const out: string[] = [];
  if (source?.kind === "action") {
    const rec = [...(state.analysis?.actions ?? []), ...(state.analysis?.worthALook ?? [])].find(
      (r) => r.id === source.actionId,
    );
    const finding = state.analysis?.findings.find((f) => f.id === rec?.findingId);
    const queries = finding?.data.queries;
    if (Array.isArray(queries)) out.push(...queries.filter((q): q is string => typeof q === "string"));
  }
  for (const q of state.analysis?.search?.queries ?? [])
    if (jaccard(words, contentWords(q.query)) >= 0.34) out.push(q.query);
  for (const k of state.keywords) if (jaccard(words, contentWords(k.keyword)) >= 0.34) out.push(k.keyword);
  const lower = topic.toLowerCase().trim();
  return [...new Set(out.map((q) => q.trim()))].filter((q) => q && q.toLowerCase() !== lower).slice(0, 8);
}

/** The brief's parts built from data alone. */
export function briefFromData(
  state: WorkspaceState,
  topic: string,
  intent: KeywordRecord["intent"],
  source: PlanItem["source"] | undefined,
  now: Date,
): ArticleBrief {
  return {
    createdAt: now.toISOString(),
    searcherNeed: NEED[intent](topic),
    outline: [],
    relatedSearches: relatedSearches(state, topic, source),
    internalLinks: relatedPages(state, topic).map((p) => ({
      url: p.url,
      title: p.pageSummary.title || p.signals?.h1 || p.url,
    })),
    reason: source?.why ?? "You added this article yourself.",
    aiProvider: null,
    checks: [],
  };
}

/** The facts an AI model may use, trimmed to fit one request. */
function factsBlock(state: WorkspaceState, topic: string): string {
  const pages = relatedPages(state, topic, 3);
  const home = factSources(state);
  const pageText = pages.map((p) => `Page ${p.url}\nTitle: ${p.pageSummary.title}\n${(p.signals?.text ?? "").slice(0, 2500)}`);
  const profile = state.businessProfile
    .filter((f) => f.status === "verified" && f.value.trim())
    .map((f) => `${f.label}: ${f.value}`);
  const fallback = !pageText.length && home.length ? [home[0].slice(0, 2500)] : [];
  return [
    `Business: ${state.organizationName} (${state.websiteDomain})`,
    profile.length ? `Verified details:\n${profile.join("\n")}` : "",
    ...pageText,
    ...fallback,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** The JSON object in a model's answer, with or without a code fence. */
export function parseJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const v = JSON.parse(text.slice(start, end + 1));
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const BRIEF_SYSTEM =
  "You plan one article for a small business's website. Use only the facts given. Never add a number, price, date, award, rating, statistic or claim that isn't in the facts. Reply with JSON only.";

export interface WrittenBrief {
  brief: ArticleBrief;
  title: string;
  seoTitle: string;
  metaDescription: string;
}

/** Checks an AI outline: 3 to 10 headings, short, with no numbers the facts don't have. */
export function checkOutline(outline: unknown, sources: string[]): { ok: boolean; outline: string[]; problems: string[] } {
  const list = Array.isArray(outline)
    ? outline.filter((h): h is string => typeof h === "string").map((h) => h.replace(/^#+\s*/, "").trim()).filter(Boolean)
    : [];
  const problems: string[] = [];
  if (list.length < 3 || list.length > 10) problems.push(`The outline has ${list.length} sections; it needs 3 to 10.`);
  if (list.some((h) => h.length > 90)) problems.push("A section heading is over 90 characters.");
  const extra = unsupportedNumbers(list.join(" "), sources);
  if (extra.length) problems.push(`The outline adds numbers that aren’t on your pages: ${extra.join(", ")}.`);
  return { ok: !problems.length, outline: list, problems };
}

/**
 * Adds the AI parts to a data-only brief. Two tries; parts that fail their
 * checks twice are left empty with the reason, never shown unchecked.
 */
export async function writeBrief(
  state: WorkspaceState,
  base: ArticleBrief,
  keyword: string,
  writer: ContentWriter,
): Promise<WrittenBrief> {
  const sources = factSources(state);
  const user = [
    `Search to target: ${keyword}`,
    `What the searcher wants: ${base.searcherNeed}`,
    base.relatedSearches.length ? `Related searches: ${base.relatedSearches.join("; ")}` : "",
    `Facts you may use:\n${factsBlock(state, keyword)}`,
    'Reply with {"title": "the article headline", "seoTitle": "25 to 65 characters, contains every word of the search", "metaDescription": "70 to 160 characters, contains every word of the search", "outline": ["3 to 10 section headings, in order"]}',
  ]
    .filter(Boolean)
    .join("\n\n");
  let outline: string[] = [];
  let title = "";
  let seoTitle = "";
  let metaDescription = "";
  let provider: string | null = null;
  const checks: string[] = [];
  const notes: string[] = [];
  for (let attempt = 0; attempt < 2 && (!outline.length || !seoTitle); attempt++) {
    const res = await writer.write(BRIEF_SYSTEM, user, 1200);
    const json = res ? parseJson(res.text) : null;
    if (!res || !json) {
      notes.push("The AI model didn’t answer in a form Seofonic could read.");
      continue;
    }
    provider = res.provider;
    if (!outline.length) {
      const o = checkOutline(json.outline, sources);
      if (o.ok) {
        outline = o.outline;
        checks.push("Outline has 3 to 10 sections and no numbers that aren’t on your pages");
        if (typeof json.title === "string" && !unsupportedNumbers(json.title, sources).length) title = json.title.trim();
      } else notes.push(...o.problems);
    }
    if (!seoTitle && typeof json.seoTitle === "string" && typeof json.metaDescription === "string") {
      const c = checkTitleDraft({ title: json.seoTitle, description: json.metaDescription }, keyword, sources);
      if (c.ok) {
        seoTitle = json.seoTitle.trim();
        metaDescription = json.metaDescription.trim();
        checks.push(...c.passed);
      } else notes.push(...c.problems);
    }
  }
  const brief: ArticleBrief = { ...base, outline, aiProvider: provider, checks: [...new Set(checks)] };
  if (!outline.length || !seoTitle)
    brief.note = `Some parts were left for you to write because the AI’s version didn’t pass the checks: ${[...new Set(notes)].join(" ")}`;
  return { brief, title, seoTitle, metaDescription };
}

const DRAFT_SYSTEM = [
  "You write one article for a small business's website, in Markdown.",
  "Use only the facts given about the business. Never invent numbers, prices, dates, statistics, studies, surveys, quotes, customer names, awards or guarantees. When a number would help, write the sentence without one.",
  "Use the section headings given as ## headings, in order. Do not write a # title.",
  "Put the search words in the first paragraph. Write plainly, for a reader, not for search engines.",
  "Only link to the business's own pages listed, using Markdown links. No other links.",
  "Reply with the article only.",
].join(" ");

export interface WrittenDraft {
  bodyMarkdown: string;
  provider: string;
  checks: string[];
  /** Links to other sites the model added, removed. */
  removedLinks: number;
}

/** Writes the body from the brief. One try, so it fits in one request. */
export async function writeDraft(
  state: WorkspaceState,
  article: Pick<ArticleRecord, "title" | "primaryKeyword" | "brief">,
  writer: ContentWriter,
): Promise<WrittenDraft | null> {
  const brief = article.brief;
  const outline = brief?.outline.length ? brief.outline : null;
  const user = [
    `Headline: ${article.title}`,
    `Search to target: ${article.primaryKeyword}`,
    brief ? `What the searcher wants: ${brief.searcherNeed}` : "",
    outline ? `Section headings:\n${outline.map((h) => `- ${h}`).join("\n")}` : "Choose 4 to 6 section headings yourself.",
    brief?.relatedSearches.length ? `Related searches to answer where they fit: ${brief.relatedSearches.join("; ")}` : "",
    brief?.internalLinks.length
      ? `The business's own pages you may link to:\n${brief.internalLinks.map((l) => `- ${l.title}: ${l.url}`).join("\n")}`
      : "",
    `Facts you may use:\n${factsBlock(state, article.primaryKeyword)}`,
    "Length: 800 to 1,200 words.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const res = await writer.write(DRAFT_SYSTEM, user, 3000);
  if (!res?.text.trim()) return null;
  let body = res.text
    .trim()
    .replace(/^```(?:markdown|md)?\s*\n/i, "")
    .replace(/\n```\s*$/, "")
    .replace(/^#\s+.+\n+/, "")
    .trim();
  const links = keepOwnLinks(body, state.websiteDomain);
  body = links.body;
  const checks: string[] = [];
  const words = wordCount(body);
  checks.push(`${words.toLocaleString("en")} words`);
  const firstPara = body.split(/\n\s*\n/).find((p) => p.trim() && !p.trim().startsWith("#")) ?? "";
  const missing = contentWords(article.primaryKeyword).filter((w) => !contentWords(firstPara).includes(w));
  checks.push(missing.length ? `The opening paragraph is missing: ${missing.join(", ")}` : "The search words are in the opening paragraph");
  checks.push(
    links.removed
      ? `Removed ${links.removed} link${links.removed === 1 ? "" : "s"} to other websites`
      : "Links only to your own site",
  );
  const claims = claimsToCheck(body, factSources(state)).length;
  checks.push(
    claims
      ? `${claims} sentence${claims === 1 ? "" : "s"} with numbers or outside claims for you to check`
      : "Every number is on your pages or in your profile",
  );
  return { bodyMarkdown: body, provider: res.provider, checks, removedLinks: links.removed };
}
