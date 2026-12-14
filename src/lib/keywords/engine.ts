import type { KeywordRecord } from "@/lib/types";

export interface OpportunityInputs {
  avgMonthlySearches: number | null; // 0..10000+ normalized
  /** 0..100, from the user; null when they haven't said. */
  businessRelevance: number | null;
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
 *
 * A missing signal is left out and the weights of the signals that are known
 * are scaled up, rather than filled with a made-up middle value. Confidence
 * drops with each missing signal, and relevance is never assumed.
 */
export function computeOpportunityScore(inputs: OpportunityInputs): {
  score: number;
  confidence: KeywordRecord["confidence"];
} {
  const parts: { weight: number; value: number | null }[] = [
    {
      weight: 0.2,
      value:
        inputs.avgMonthlySearches === null
          ? null
          : inputs.avgMonthlySearches <= 0
            ? 10
            : Math.min(100, Math.round((Math.log10(inputs.avgMonthlySearches + 1) / 4) * 100)),
    },
    {
      weight: 0.3,
      value: inputs.businessRelevance === null ? null : Math.max(0, Math.min(100, inputs.businessRelevance)),
    },
    { weight: 0.2, value: INTENT_VALUE_MAP[inputs.intent] },
    {
      weight: 0.2,
      value:
        inputs.organicDifficultyEstimate === null
          ? null
          : Math.max(0, Math.min(100, 100 - inputs.organicDifficultyEstimate)),
    },
    { weight: 0.1, value: inputs.hasExistingPage ? 35 : 90 },
  ];
  const known = parts.filter((p) => p.value !== null);
  const missingSignals = parts.length - known.length;
  const totalWeight = known.reduce((s, p) => s + p.weight, 0);
  const weighted = known.reduce((s, p) => s + p.weight * p.value!, 0) / totalWeight;

  const confidence: KeywordRecord["confidence"] =
    missingSignals === 0 ? "high" : missingSignals === 1 ? "medium" : "reduced";

  return {
    score: Math.round(weighted),
    confidence,
  };
}
