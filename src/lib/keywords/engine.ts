import type { KeywordRecord } from "@/lib/types";

export interface OpportunityInputs {
  avgMonthlySearches: number | null; // 0..10000+ normalized
  businessRelevance: number; // 0..100
  intent: KeywordRecord["intent"];
  organicDifficultyEstimate: number | null; // 0..100 (higher = harder)
  hasExistingPage: boolean;
}

const INTENT_VALUE_MAP: Record<KeywordRecord["intent"], number> = {
  transactional: 95,
  commercial: 85,
  navigational: 55,
  informational: 65,
};

export function classifyTailType(keyword: string): KeywordRecord["tailType"] {
  const words = keyword.trim().split(/\s+/).filter(Boolean).length;
  if (words <= 2) return "short-tail";
  if (words === 3) return "mid-tail";
  return "long-tail";
}

export function classifyIntent(keyword: string): KeywordRecord["intent"] {
  const q = keyword.toLowerCase();
  if (/\b(buy|pricing|price|cost|demo|trial|signup|download|subscribe|quote)\b/.test(q)) {
    return "transactional";
  }
  if (/\b(best|top|vs|versus|alternative|alternatives|review|reviews|comparison|software|platform|tool)\b/.test(q)) {
    return "commercial";
  }
  if (/\b(login|dashboard|app|portal|account)\b/.test(q)) {
    return "navigational";
  }
  return "informational";
}

/**
 * PRD FR-005 Opportunity Score:
 * Demand 20% + Business Relevance 30% + Intent Value 20% + Ranking Feasibility 20% + Content Gap 10%
 * Never substitutes advertiser competition for organic difficulty.
 */
export function computeOpportunityScore(inputs: OpportunityInputs): {
  score: number;
  confidence: KeywordRecord["confidence"];
} {
  let missingSignals = 0;

  // Demand (0..100) using log scale up to 10,000 monthly searches
  let demandScore = 40;
  if (inputs.avgMonthlySearches === null) {
    missingSignals += 1;
  } else if (inputs.avgMonthlySearches <= 0) {
    demandScore = 10;
  } else {
    demandScore = Math.min(100, Math.round((Math.log10(inputs.avgMonthlySearches + 1) / 4) * 100));
  }

  const relevanceScore = Math.max(0, Math.min(100, inputs.businessRelevance));
  const intentScore = INTENT_VALUE_MAP[inputs.intent];

  let feasibilityScore = 50;
  if (inputs.organicDifficultyEstimate === null) {
    missingSignals += 1;
  } else {
    feasibilityScore = Math.max(0, Math.min(100, 100 - inputs.organicDifficultyEstimate));
  }

  const contentGapScore = inputs.hasExistingPage ? 35 : 90;

  const weighted =
    demandScore * 0.2 +
    relevanceScore * 0.3 +
    intentScore * 0.2 +
    feasibilityScore * 0.2 +
    contentGapScore * 0.1;

  const confidence: KeywordRecord["confidence"] =
    missingSignals === 0 ? "high" : missingSignals === 1 ? "medium" : "reduced";

  return {
    score: Math.round(weighted),
    confidence,
  };
}
