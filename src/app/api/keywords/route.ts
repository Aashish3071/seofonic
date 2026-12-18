import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  classifyIntent,
  classifyTailType,
  computeOpportunityScore,
  pageCovers,
} from "@/lib/keywords/engine";
import { keywordProvider, research, phraseKey } from "@/lib/seo/keywords";
import { countryOf, pagesFor } from "@/lib/engine/collect";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import type { KeywordRecord } from "@/lib/types";

const AddKeywordSchema = z.object({
  keyword: z.string().trim().min(2).max(160),
  businessRelevance: z.number().min(0).max(100).nullable().optional().default(null),
  cluster: z.string().min(2).max(80).optional().default("General Discovery"),
  mappedUrl: z.string().nullable().optional().default(null),
});

export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const body = await request.json().catch(() => null);
  const parsed = AddKeywordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid keyword payload." },
      { status: 400 },
    );
  }

  const limited = await reserve(row.id, "keywords");
  if (limited) return limited;
  const data = parsed.data;
  if (row.state.keywords.some(k => phraseKey(k.keyword) === phraseKey(data.keyword)))
    return NextResponse.json({ error: "This keyword is already saved." }, { status: 409 });
  const intent = classifyIntent(data.keyword);
  const tailType = classifyTailType(data.keyword);
  let avgMonthlySearches = null as number | null;
  let advertiserCompetition: KeywordRecord["advertiserCompetition"] = "UNKNOWN";
  let bidLow: number | null = null;
  let bidHigh: number | null = null;
  let source: KeywordRecord["source"] = "seed_analysis";

  const country = row.state.discovery?.country || countryOf(row.state.marketLocale);
  const provider = keywordProvider();
  let organicDifficultyEstimate: number | null = null;
  if (provider && country) {
    try {
      const ideas = await research(provider, { seeds: [data.keyword], country, language: "en", exact: true });
      const hit = ideas.find(i => phraseKey(i.keyword) === phraseKey(data.keyword));
      if (hit) {
        avgMonthlySearches = hit.avgMonthlySearches;
        organicDifficultyEstimate = hit.organicDifficultyEstimate ?? null;
        advertiserCompetition = hit.competition === "UNSPECIFIED" ? "UNKNOWN" : hit.competition;
        bidLow = hit.bidLow;
        bidHigh = hit.bidHigh;
        source = provider.id === "dataforseo" ? "dataforseo" : "google_ads_keyword_planner";
      }
    } catch {
      console.error("seo.keyword_lookup_failed", { workspaceId: row.id, provider: provider.id });
      // Keep the phrase even if a provider is down. Unknown values remain null.
    }
  }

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
    market: country || undefined,
    refreshedAt: new Date().toISOString(),
  };

  const state = row.state;
  state.keywords = [newRecord, ...state.keywords];
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;

  return NextResponse.json({ keyword: newRecord, keywords: state.keywords });
}
