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

/**
 * PRD FR-010 Independent QA Gate:
 * Factual evidence 25%, Intent 20%, Originality 20%, Relevance 15%, Readability 10%, On-page SEO 10%.
 * Pass threshold: 85/100. Hard failures override score.
 */
export function evaluateArticleQa(input: QaEvaluationInput): QaBreakdown {
  const body = input.bodyMarkdown.trim();
  const words = body ? body.split(/\s+/).length : 0;
  const keywordLower = input.primaryKeyword.toLowerCase();
  const bodyLower = body.toLowerCase();
  const headings = body.match(/^#{1,3}\s+.+$/gm) ?? [];

  const hardFailures: string[] = [];

  if (input.sources.length === 0) {
    hardFailures.push("No traceable evidence sources attached (minimum 1 verified source required).");
  }
  if (input.hasUnverifiedClaims) {
    hardFailures.push("Contains unsupported or unverified factual claims.");
  }
  if (input.hasCopiedText) {
    hardFailures.push("Plagiarism / copied content check triggered.");
  }
  if (words < 300) {
    hardFailures.push(`Draft is too thin (${words} words); minimum 300 words required for evaluation.`);
  }

  const factualEvidence = Math.min(100, input.sources.length >= 3 ? 94 : input.sources.length * 32);
  const intent = bodyLower.includes(keywordLower) && headings.length >= 3 ? 90 : 72;
  const originality = input.hasCopiedText ? 20 : 91;
  const relevance =
    input.seoTitle.toLowerCase().includes(keywordLower) || bodyLower.includes(keywordLower) ? 92 : 70;
  const readability = headings.length >= 3 && words >= 400 ? 89 : 74;

  let onPageSeo = 60;
  if (input.seoTitle.length >= 30 && input.seoTitle.length <= 65) onPageSeo += 15;
  if (input.metaDescription.length >= 80 && input.metaDescription.length <= 160) onPageSeo += 15;
  if (headings.length >= 2) onPageSeo += 10;
  onPageSeo = Math.min(100, onPageSeo);

  const weightedScore = Math.round(
    factualEvidence * 0.25 +
      intent * 0.2 +
      originality * 0.2 +
      relevance * 0.15 +
      readability * 0.1 +
      onPageSeo * 0.1
  );

  const ymylReviewRequired = YMYL_PATTERN.test(body) || YMYL_PATTERN.test(input.title);
  const passed = weightedScore >= 85 && hardFailures.length === 0;

  return {
    factualEvidence,
    intent,
    originality,
    relevance,
    readability,
    onPageSeo,
    weightedScore,
    passed,
    hardFailures,
    ymylReviewRequired,
  };
}
