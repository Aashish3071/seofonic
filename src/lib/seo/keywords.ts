import type { KeywordIdea } from "../engine/model";
import { fetchKeywordIdeas, GEO, LANGUAGE } from "../engine/sources/googleAds";
import { configured } from "../engine/sources/env";

type Env = Record<string, string | undefined>;
type Request = Parameters<typeof fetchKeywordIdeas>[0];
export interface KeywordProvider {
  id: "google_ads" | "dataforseo";
  name: string;
  read: (request: Request) => Promise<KeywordIdea[]>;
}
export const phraseKey = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");

type Overview = {
  keyword?: string;
  location_code?: number;
  language_code?: string;
  keyword_info?: { search_volume?: number };
  keyword_properties?: { keyword_difficulty?: number };
};
function value(n: unknown, max = Number.MAX_SAFE_INTEGER) {
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 0 && n <= max ? n : null;
}
async function overview({seeds, country, language, env = process.env, today}: Request): Promise<KeywordIdea[]> {
  const keywords = [...new Set(seeds.map(phraseKey).filter(Boolean))].slice(0, 100);
  if (!keywords.length) return [];
  const location = Number(GEO[country]);
  const auth = Buffer.from(env.DATAFORSEO_LOGIN + ":" + env.DATAFORSEO_PASSWORD).toString("base64");
  const response = await fetch("https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_overview/live", {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(20000),
    headers: { Authorization: "Basic " + auth, "Content-Type": "application/json" },
    body: JSON.stringify([{keywords, location_code: location, language_code: language}]),
  });
  if (!response.ok) throw Error("Keyword research failed (HTTP " + response.status + ").");
  const data = await response.json();
  const task = data?.tasks?.[0];
  if (data?.status_code !== 20000 || task?.status_code !== 20000) throw Error("Keyword research could not finish.");
  const items: Overview[] = task.result?.[0]?.items ?? [];
  return items.flatMap(item => {
    if (!item.keyword || !keywords.includes(phraseKey(item.keyword)) ||
        item.location_code !== location || item.language_code !== language) return [];
    return [{
      keyword: item.keyword, country, language, fetchedMonth: (today ?? new Date().toISOString()).slice(0,7),
      avgMonthlySearches: value(item.keyword_info?.search_volume),
      organicDifficultyEstimate: value(item.keyword_properties?.keyword_difficulty, 100),
      competition: "UNSPECIFIED" as const, bidLow: null, bidHigh: null, relevant: null, mappedPage: null,
    }];
  });
}

// No automatic failover. A change of provider can incur fees or disclose customer data.
export function keywordProvider(env: Env = process.env, google = fetchKeywordIdeas): KeywordProvider | null {
  const id = env.SEO_KEYWORD_PROVIDER?.trim() || "google_ads";
  if (id === "dataforseo" && configured("dataforseo", env))
    return {id, name: "DataForSEO", read: overview};
  if (id === "google_ads" && configured("google_ads", env))
    return {id, name: "Google Keyword Planner", read: google};
  return null;
}

export async function research(provider: KeywordProvider, request: Request): Promise<KeywordIdea[]> {
  if (!Object.hasOwn(GEO, request.country) || !Object.hasOwn(LANGUAGE, request.language))
    throw Error("Choose a supported market for keyword estimates.");
  const ideas = await provider.read(request);
  return ideas.filter(i => i.country === request.country && i.language === request.language)
    .map(i => ({...i, provider: provider.id, avgMonthlySearches: value(i.avgMonthlySearches),
      organicDifficultyEstimate: value(i.organicDifficultyEstimate, 100)}));
}

// Merge only exact results. A failed lookup should not erase a previously measured estimate.
export function refreshKeywords(records: import("@/lib/types").KeywordRecord[], ideas: KeywordIdea[], now: string) {
  const byPhrase = new Map(ideas.map(i => [phraseKey(i.keyword), i]));
  return records.map(record => {
    const item = byPhrase.get(phraseKey(record.keyword));
    if (!item?.provider || (record.market && item.country !== record.market) ||
        item.avgMonthlySearches === null || item.language !== "en") return record;
    return {
      ...record, market: item.country, refreshedAt: now,
      source: item.provider === "dataforseo" ? "dataforseo" as const : "google_ads_keyword_planner" as const,
      avgMonthlySearches: item.avgMonthlySearches,
      organicDifficultyEstimate: item.organicDifficultyEstimate ?? null,
      advertiserCompetition: item.competition === "UNSPECIFIED" ? "UNKNOWN" as const : item.competition,
      bidLow: item.bidLow, bidHigh: item.bidHigh,
    };
  });
}
