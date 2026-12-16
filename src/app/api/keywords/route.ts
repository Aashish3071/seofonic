import { NextResponse } from "next/server";
import { z } from "zod";
import {
  classifyIntent,
  classifyTailType,
  computeOpportunityScore,
  pageCovers,
} from "@/lib/keywords/engine";
import { configured } from "@/lib/engine/sources/env";
import { GEO, fetchKeywordIdeas } from "@/lib/engine/sources/googleAds";
import { countryOf, pagesFor } from "@/lib/engine/collect";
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
  let avgMonthlySearches = data.avgMonthlySearches ?? null;
  let advertiserCompetition: KeywordRecord["advertiserCompetition"] = "UNKNOWN";
  let bidLow: number | null = null;
  let bidHigh: number | null = null;
  let source: KeywordRecord["source"] = "seed_analysis";

  // Live volume and cost-per-click from Google Keyword Planner. A number the
  // user typed is kept; Google fills only what was left blank, and only when
  // Google returns this exact phrase for the workspace's own country (never a
  // worldwide figure in its place). Any failure falls back to the manual flow.
  const country = countryOf(row.state.marketLocale);
  if (avgMonthlySearches === null && configured("google_ads") && GEO[country]) {
    try {
      const ideas = await fetchKeywordIdeas({
        seeds: [data.keyword.trim()],
        country,
        language: "en",
      });
      const wanted = data.keyword.trim().toLowerCase();
      const hit = ideas.find((i) => i.keyword.toLowerCase() === wanted);
      if (hit && hit.avgMonthlySearches !== null) {
        avgMonthlySearches = hit.avgMonthlySearches;
        advertiserCompetition = hit.competition === "UNSPECIFIED" ? "UNKNOWN" : hit.competition;
        bidLow = hit.bidLow;
        bidHigh = hit.bidHigh;
        source = "google_ads_keyword_planner";
      }
    } catch {
      // Keep the manual flow; the score then says it lacks volume.
    }
  }
  const organicDifficultyEstimate = data.organicDifficultyEstimate ?? null;

  const { score, confidence } = computeOpportunityScore({
    avgMonthlySearches,
    businessRelevance: data.businessRelevance ?? null,
    intent,
    organicDifficultyEstimate,
    hasExistingPage: data.mappedUrl ? true : pageCovers(data.keyword, pagesFor(row.state)),
  });

  const newRecord: KeywordRecord = {
    id: `kw-${Date.now()}`,
    keyword: data.keyword.trim(),
    avgMonthlySearches,
    advertiserCompetition,
    bidLow,
    bidHigh,
    organicDifficultyEstimate,
    tailType,
    intent,
    branded: false,
    cluster: data.cluster,
    mappedUrl: data.mappedUrl,
    currentGscPosition: null,
    opportunityScore: score,
    confidence,
    source,
    refreshedAt: new Date().toISOString(),
  };

  const state = row.state;
  state.keywords = [newRecord, ...state.keywords];
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;

  return NextResponse.json({ keyword: newRecord, keywords: state.keywords });
}
