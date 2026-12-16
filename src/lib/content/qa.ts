import type { QaBreakdown } from "@/lib/types";

export interface QaEvaluationInput {
  title: string;
  seoTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  bodyMarkdown: string;
  sources: string[];
  hasUnverifiedClaims?: boolean;
  hasCopiedText?: boolean;
}

const YMYL_PATTERN =
  /\b(medical|diagnosis|prescription|dosage|clinical|legal advice|lawsuit|tax filing|investment advice|securities|fiduciary)\b/i;

/** The parts Seofonic can't measure yet, and why. Shown instead of a number. */
export const NOT_MEASURED: Record<"factualEvidence" | "intent" | "originality", string> = {
  factualEvidence:
    "Seofonic doesn’t check claims against their sources yet. A person checks each claim before it’s ready.",
  intent: "Seofonic can’t yet tell whether a draft answers what searchers want. A person checks this.",
  originality:
    "Seofonic checks drafts against your own pages only, not the rest of the web. A person checks the draft isn’t copied.",
};

const STOP = new Set("a an and the of for to in on with by at or is are your you how what best near".split(" "));
const words = (s: string) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !STOP.has(w));

/** Share of the keyword's words found in a text, 0 to 1. */
function keywordCoverage(keyword: string, text: string) {
  const k = [...new Set(words(keyword))];
  if (!k.length) return 0;
  const t = new Set(words(text));
  return k.filter((w) => t.has(w) || t.has(w + "s") || (w.endsWith("s") && t.has(w.slice(0, -1)))).length / k.length;
}

function syllables(word: string) {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}

/** Flesch reading ease, clamped to 0..100 (higher is easier). */
export function fleschReadingEase(text: string): number | null {
  const plain = text.replace(/^#{1,6}\s+/gm, "").replace(/[*_`>[\]()]/g, " ");
  const sentenceCount = (plain.match(/[^.!?]+[.!?]+/g) ?? []).length || (plain.trim() ? 1 : 0);
  const list = plain.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) ?? [];
  if (list.length < 100 || !sentenceCount) return null;
  const syl = list.reduce((s, w) => s + syllables(w), 0);
  const score = 206.835 - 1.015 * (list.length / sentenceCount) - 84.6 * (syl / list.length);
  return Math.round(Math.max(0, Math.min(100, score)));
}

/**
 * PRD FR-010 Independent QA Gate. The rubric is Factual evidence 25%, Intent
 * 20%, Originality 20%, Relevance 15%, Readability 10%, On-page SEO 10%.
 * Only relevance, readability and on-page SEO are measured today; the other
 * three are shown as "Not measured" with the reason, never as a fixed number.
 * The score is the weighted average of the measured parts, and a draft is
 * ready only with 85 or more, no hard failures and a person's sign-off.
 */
export function evaluateArticleQa(input: QaEvaluationInput): QaBreakdown {
  const body = input.bodyMarkdown.trim();
  const wordCount = body ? body.split(/\s+/).length : 0;
  const headings = body.match(/^#{1,3}\s+.+$/gm) ?? [];

  const hardFailures: string[] = [];
  if (input.sources.length === 0) {
    hardFailures.push("No traceable evidence sources attached (minimum 1 verified source required).");
  }
  if (input.hasUnverifiedClaims) {
    hardFailures.push("Has sentences with numbers or outside claims that a person hasn’t checked yet.");
  }
  if (input.hasCopiedText) {
    hardFailures.push("Repeats a passage of 12 or more words from one of your own pages.");
  }
  if (wordCount < 300) {
    hardFailures.push(`Draft is too thin (${wordCount} words); minimum 300 words required for evaluation.`);
  }

  // Relevance: the search's words in the SEO title, the opening and the headings.
  const opening = body.replace(/^#{1,6}\s+.+$/gm, "").split(/\s+/).slice(0, 100).join(" ");
  const relevance = Math.round(
    100 *
      (0.4 * keywordCoverage(input.primaryKeyword, input.seoTitle) +
        0.3 * keywordCoverage(input.primaryKeyword, opening) +
        0.3 * keywordCoverage(input.primaryKeyword, headings.join(" "))),
  );

  const readability = fleschReadingEase(body);

  let onPageSeo = 0;
  if (input.seoTitle.length >= 30 && input.seoTitle.length <= 65) onPageSeo += 35;
  if (input.metaDescription.length >= 80 && input.metaDescription.length <= 160) onPageSeo += 35;
  if (headings.length >= 2) onPageSeo += 15;
  if (keywordCoverage(input.primaryKeyword, input.seoTitle) === 1) onPageSeo += 15;

  const measured = [
    { value: relevance, weight: 0.15 },
    { value: readability, weight: 0.1 },
    { value: onPageSeo, weight: 0.1 },
  ].filter((p): p is { value: number; weight: number } => p.value !== null);
  const totalWeight = measured.reduce((s, p) => s + p.weight, 0);
  const weightedScore = Math.round(measured.reduce((s, p) => s + p.value * p.weight, 0) / totalWeight);

  const ymylReviewRequired = YMYL_PATTERN.test(body) || YMYL_PATTERN.test(input.title);
  const passed = weightedScore >= 85 && hardFailures.length === 0;

  return {
    factualEvidence: null,
    intent: null,
    originality: null,
    relevance,
    readability,
    onPageSeo,
    weightedScore,
    measuredWeight: Math.round(totalWeight * 100),
    notMeasured: NOT_MEASURED,
    passed,
    hardFailures,
    ymylReviewRequired,
  };
}
