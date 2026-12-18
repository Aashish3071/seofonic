/**
 * Google Ads Keyword Planner (generateKeywordIdeas). Volumes are Google's
 * approximate figures, so every one is labelled Estimated. Needs project access: Explorer access can't call Keyword Planner.
 */
import type { KeywordIdea } from "../model";

export const DEFAULT_ADS_API_VERSION = "v26";

interface IdeaResult {
  text?: string;
  keywordIdeaMetrics?: {
    avgMonthlySearches?: string | number;
    competition?: string;
    lowTopOfPageBidMicros?: string | number;
    highTopOfPageBidMicros?: string | number;
  };
}

const num = (v: string | number | undefined) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const micros = (v: string | number | undefined) => {
  const n = num(v);
  return n === null ? null : Math.round(n / 10_000) / 100;
};

export function toKeywordIdeas(
  results: IdeaResult[],
  opts: { country: string; language: string; fetchedMonth: string },
): KeywordIdea[] {
  return results
    .filter((r) => r.text)
    .map((r) => {
      const m = r.keywordIdeaMetrics ?? {};
      const c = m.competition;
      return {
        keyword: r.text!,
        country: opts.country,
        language: opts.language,
        fetchedMonth: opts.fetchedMonth,
        avgMonthlySearches: num(m.avgMonthlySearches),
        competition: c === "LOW" || c === "MEDIUM" || c === "HIGH" ? c : "UNSPECIFIED",
        bidLow: micros(m.lowTopOfPageBidMicros),
        bidHigh: micros(m.highTopOfPageBidMicros),
        // Relevance is the user's call, never assumed.
        relevant: null,
        mappedPage: null,
      };
    });
}

/** Geo target and language constants for the markets Seofonic supports now. */
export const GEO: Record<string, string> = { IN: "2356", US: "2840", GB: "2826", AU: "2036", CA: "2124" };
export const LANGUAGE: Record<string, string> = { en: "1000", hi: "1023" };

type Env = Record<string, string | undefined>;

async function adsAccessToken(env: Env): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: env.GOOGLE_ADS_CLIENT_ID!,
      client_secret: env.GOOGLE_ADS_CLIENT_SECRET!,
      refresh_token: env.GOOGLE_ADS_REFRESH_TOKEN!,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Google Ads sign-in failed (HTTP ${res.status}).`);
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google Ads sign-in returned no token.");
  return data.access_token;
}

export async function fetchKeywordIdeas(params: {
  seeds: string[];
  url?: string;
  country: string;
  language: string;
  env?: Env;
  today?: string;
  exact?: boolean;
}): Promise<KeywordIdea[]> {
  const env = params.env ?? process.env;
  const version = env.GOOGLE_ADS_API_VERSION?.trim() || DEFAULT_ADS_API_VERSION;
  const customer = env.GOOGLE_ADS_CUSTOMER_ID!.replace(/[-\s]/g, "");
  if (!/^v\d+$/.test(version) || !/^\d{10}$/.test(customer)) throw Error("Check the Google Ads customer ID and version.");
  const token = await adsAccessToken(env);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
  const developerToken = env.GOOGLE_ADS_DEVELOPER_TOKEN?.trim();
  if (developerToken) headers["developer-token"] = developerToken;
  if (env.GOOGLE_ADS_LOGIN_CUSTOMER_ID?.trim())
    headers["login-customer-id"] = env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g, "");
  const seed =
    params.url && params.seeds.length
      ? { keywordAndUrlSeed: { keywords: params.seeds.slice(0, 20), url: params.url } }
      : params.url
        ? { urlSeed: { url: params.url } }
        : { keywordSeed: { keywords: params.seeds.slice(0, 20) } };
  const method = params.exact ? "generateKeywordHistoricalMetrics" : "generateKeywordIdeas";
  const res = await fetch(
    `https://googleads.googleapis.com/${version}/customers/${customer}:${method}`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        language: `languageConstants/${LANGUAGE[params.language] ?? LANGUAGE.en}`,
        geoTargetConstants: GEO[params.country] ? [`geoTargetConstants/${GEO[params.country]}`] : [],
        keywordPlanNetwork: "GOOGLE_SEARCH",
        ...(params.exact ? { keywords: params.seeds.slice(0, 100) } : { includeAdultKeywords: false, pageSize: 500, ...seed }),
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (res.status === 403)
    throw new Error("Google Ads refused the call. Keyword Planner needs Basic access for the Google Cloud project.");
  if (!res.ok) throw new Error(`Google Ads answered HTTP ${res.status}.`);
  const data = (await res.json()) as { results?: (IdeaResult & { keywordMetrics?: IdeaResult["keywordIdeaMetrics"] })[] };
  return toKeywordIdeas((data.results ?? []).map(r => params.exact ? {text: r.text, keywordIdeaMetrics: r.keywordMetrics} : r), {
    country: params.country,
    language: params.language,
    fetchedMonth: (params.today ?? new Date().toISOString()).slice(0, 7),
  });
}
