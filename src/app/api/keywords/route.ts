import { NextResponse } from "next/server";
import { z } from "zod";
import {
  classifyIntent,
  classifyTailType,
  computeOpportunityScore,
} from "@/lib/keywords/engine";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import type { KeywordRecord } from "@/lib/types";

const AddKeywordSchema = z.object({
  keyword: z.string().min(2).max(160),
  avgMonthlySearches: z.number().int().min(0).nullable().optional(),
  organicDifficultyEstimate: z.number().min(0).max(100).nullable().optional(),
  businessRelevance: z.number().min(0).max(100).nullable().optional().default(null),
  cluster: z.string().min(2).max(80).optional().default("General Discovery"),
  mappedUrl: z.string().nullable().optional().default(null),
});

export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const body = await request.json();
  const parsed = AddKeywordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid keyword payload." },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const intent = classifyIntent(data.keyword);
  const tailType = classifyTailType(data.keyword);
  const avgMonthlySearches = data.avgMonthlySearches ?? null;
  const organicDifficultyEstimate = data.organicDifficultyEstimate ?? null;

  const { score, confidence } = computeOpportunityScore({
    avgMonthlySearches,
    businessRelevance: data.businessRelevance ?? null,
    intent,
    organicDifficultyEstimate,
    hasExistingPage: Boolean(data.mappedUrl),
  });

  const newRecord: KeywordRecord = {
    id: `kw-${Date.now()}`,
    keyword: data.keyword.trim(),
    avgMonthlySearches,
    advertiserCompetition: "UNKNOWN",
    organicDifficultyEstimate,
    tailType,
    intent,
    branded: false,
    cluster: data.cluster,
    mappedUrl: data.mappedUrl,
    currentGscPosition: null,
    opportunityScore: score,
    confidence,
    source: "seed_analysis",
    refreshedAt: new Date().toISOString(),
  };

  const state = row.state;
  state.keywords = [newRecord, ...state.keywords];
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;

  return NextResponse.json({ keyword: newRecord, keywords: state.keywords });
}
