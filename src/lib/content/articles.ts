/**
 * Checks and bookkeeping for articles: which sentences need a person to
 * check them, whether a draft copies the user's own pages, saved versions,
 * the QA score, and the monthly draft allowance.
 */
import { pagesFor } from "@/lib/engine/collect";
import { unsupportedNumbers } from "@/lib/engine/drafts";
import { contentWords, coverage, hostOf, sameSite } from "@/lib/engine/text";
import type { ArticleRecord, ArticleVersion, WorkspaceState } from "@/lib/types";
import { evaluateArticleQa } from "./qa";

export const VERSION_LIMIT = 20;
/** Words in a row that count as copied when they match one of the user's pages. */
export const COPY_RUN = 12;

/** Words in a text, as the QA gate counts them. */
export const wordCount = (body: string) => (body.trim() ? body.trim().split(/\s+/).length : 0);

/** Text Seofonic may treat as fact: the user's own pages and verified profile details. */
export function factSources(state: WorkspaceState): string[] {
  const pages = pagesFor(state)
    .map((p) => `${p.pageSummary.title}\n${p.signals?.headings?.join("\n") ?? ""}\n${p.signals?.text ?? ""}`)
    .filter((t) => t.trim());
  const profile = state.businessProfile
    .filter((f) => f.status === "verified" && f.value.trim())
    .map((f) => `${f.label}: ${f.value}`);
  return [...pages, ...profile];
}

/** The user's pages that best fit a topic, by shared words. */
export function relatedPages(state: WorkspaceState, topic: string, limit = 5) {
  const words = contentWords(topic);
  return pagesFor(state)
    .map((p) => {
      const pageWords = contentWords(
        `${p.pageSummary.title} ${p.signals?.h1 ?? ""} ${(p.signals?.headings ?? []).join(" ")}`,
      );
      return { page: p, score: coverage(words, pageWords) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.page.url.localeCompare(b.page.url))
    .slice(0, limit)
    .map((x) => x.page);
}

const SENTENCE = /[^.!?\n]+[.!?]?/g;
/** Words that present something as an outside fact a reader would trust. */
const CLAIM_WORDS =
  /\b(stud(y|ies)|research(ers)?|surveys?|according to|statistics?|percent|experts? (say|agree|recommend)|data shows?|proven|guarantee[sd]?)\b|%/i;

/**
 * Sentences a person must check before publishing: any with a number that
 * isn't on the user's pages or verified profile, and any that cite research,
 * surveys or experts. Headings are skipped.
 */
export function claimsToCheck(body: string, sources: string[]): string[] {
  const found: string[] = [];
  for (const line of body.split("\n")) {
    if (/^\s*#/.test(line)) continue;
    for (const m of line.match(SENTENCE) ?? []) {
      const sentence = m.replace(/^[\s>*\-+\d.)]+/, "").trim();
      if (sentence.length < 12) continue;
      if (unsupportedNumbers(sentence, sources).length || CLAIM_WORDS.test(sentence)) found.push(sentence);
    }
  }
  return [...new Set(found)].slice(0, 30);
}

const runWords = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Passages of COPY_RUN or more words that also appear, word for word, on one of the user's pages. */
export function copiedPassages(body: string, pages: string[]): string[] {
  const shingles = new Set<string>();
  for (const page of pages) {
    const w = runWords(page);
    for (let i = 0; i + COPY_RUN <= w.length; i++) shingles.add(w.slice(i, i + COPY_RUN).join(" "));
  }
  if (!shingles.size) return [];
  const w = runWords(body);
  const hits: string[] = [];
  for (let i = 0; i + COPY_RUN <= w.length; i++) {
    const s = w.slice(i, i + COPY_RUN).join(" ");
    if (shingles.has(s)) {
      hits.push(s);
      i += COPY_RUN - 1;
    }
  }
  return hits;
}

/** Turns links to other websites into plain text; links to the user's own site stay. */
export function keepOwnLinks(body: string, domain: string): { body: string; removed: number } {
  let removed = 0;
  const out = body.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label: string, href: string) => {
    if (href.startsWith("/") && !href.startsWith("//")) return all;
    if (/^https?:\/\//i.test(href) && sameSite(href, domain)) return all;
    removed += 1;
    return label;
  });
  return { body: out, removed };
}

/** A URL-friendly slug from a title. */
export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
      .replace(/-+$/g, "") || "article"
  );
}

/** Keeps the article's current text as a version, newest first. */
export function withVersion(article: ArticleRecord, by: string, note: string, at: string): ArticleRecord {
  if (!article.bodyMarkdown.trim() && !article.seoTitle.trim()) return article;
  const v: ArticleVersion = {
    at,
    by,
    title: article.title,
    seoTitle: article.seoTitle,
    metaDescription: article.metaDescription,
    bodyMarkdown: article.bodyMarkdown,
    note,
  };
  return { ...article, versions: [v, ...(article.versions ?? [])].slice(0, VERSION_LIMIT) };
}

const sameList = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * Re-checks an article after any change: word count, sentences to check,
 * copying, and the QA score. A change to the sentences to check clears the
 * person's earlier sign-off, and any change clears approval.
 */
export function reviewArticle(state: WorkspaceState, article: ArticleRecord): ArticleRecord {
  const sources = factSources(state);
  const claims = claimsToCheck(article.bodyMarkdown, sources);
  const claimsCheckedBy = sameList(claims, article.claimsToCheck) ? article.claimsCheckedBy : undefined;
  const copied = copiedPassages(
    article.bodyMarkdown,
    pagesFor(state).map((p) => p.signals?.text ?? ""),
  );
  const qa = evaluateArticleQa({
    title: article.title,
    seoTitle: article.seoTitle,
    metaDescription: article.metaDescription,
    primaryKeyword: article.primaryKeyword,
    bodyMarkdown: article.bodyMarkdown,
    sources: article.sources,
    hasUnverifiedClaims: claims.length > 0 && !claimsCheckedBy,
    hasCopiedText: copied.length > 0,
  });
  return {
    ...article,
    wordCount: wordCount(article.bodyMarkdown),
    claimsToCheck: claims,
    claimsCheckedBy,
    qa,
  };
}

/** The draft allowance, reset when a new month starts. */
export function monthlyUsage(state: WorkspaceState, now: Date): { used: number; limit: number; month: string } {
  const month = now.toISOString().slice(0, 7);
  const used = state.articlesMonth === month ? state.monthlyArticlesUsed : 0;
  return { used, limit: state.monthlyArticlesLimit, month };
}

/** The site's host without www, for comparing addresses. */
export const siteHostOf = (state: WorkspaceState) => hostOf(state.websiteDomain);
