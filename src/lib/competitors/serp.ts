/**
 * PRD FR-006: search result competitors, from a licensed source. Who appears
 * in Google's top 10 organic results for this website's saved keywords, read
 * from DataForSEO's live search results. Each keyword is one paid request,
 * so a check runs only when the user asks, for at most SERP_KEYWORD_LIMIT
 * keywords. Without DataForSEO's keys nothing is looked up or shown.
 */
import { GEO } from "@/lib/engine/sources/googleAds";
import { configured } from "@/lib/engine/sources/env";
import { hostOf, sameSite } from "@/lib/engine/text";
import type { KeywordRecord, SerpCheck } from "@/lib/types";

type Env = Record<string, string | undefined>;

/** Most keywords one check looks up. */
export const SERP_KEYWORD_LIMIT = 5;
/** Most sites a check lists. */
export const SERP_DOMAIN_LIMIT = 12;

export const serpConfigured = (env: Env = process.env) => configured("dataforseo", env);

export interface SerpResult {
  position: number;
  url: string;
  domain: string;
  title: string;
}

type Item = { type?: string; rank_group?: number; url?: string; domain?: string; title?: string };

/** Google's top 10 organic results for one keyword in one country. */
export async function topResults(
  keyword: string,
  country: string,
  env: Env = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<SerpResult[]> {
  const location = Number(GEO[country]);
  if (!location) throw Error("This market isn’t supported.");
  const auth = Buffer.from(env.DATAFORSEO_LOGIN + ":" + env.DATAFORSEO_PASSWORD).toString("base64");
  const response = await fetchImpl("https://api.dataforseo.com/v3/serp/google/organic/live/regular", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(25_000),
    headers: { Authorization: "Basic " + auth, "Content-Type": "application/json" },
    body: JSON.stringify([{ keyword, location_code: location, language_code: "en", depth: 10 }]),
  });
  if (!response.ok) throw Error(`The search results lookup failed (HTTP ${response.status}).`);
  const data = await response.json();
  const task = data?.tasks?.[0];
  if (data?.status_code !== 20000 || task?.status_code !== 20000) throw Error("The search results lookup couldn’t finish.");
  const items: Item[] = task.result?.[0]?.items ?? [];
  return items.flatMap((i) => {
    const position = i.rank_group;
    if (i.type !== "organic" || typeof position !== "number" || position < 1 || position > 10 || !i.url) return [];
    const domain = hostOf(i.domain || i.url);
    return domain ? [{ position, url: i.url, domain, title: (i.title ?? "").slice(0, 200) }] : [];
  });
}

/** The keywords to look up: not about the brand, most searched first, then newest. */
export function serpKeywords(keywords: KeywordRecord[]): string[] {
  return [...keywords]
    .filter((k) => !k.branded)
    .sort((a, b) => (b.avgMonthlySearches ?? -1) - (a.avgMonthlySearches ?? -1))
    .map((k) => k.keyword.trim())
    .filter((k, i, all) => k && all.findIndex((x) => x.toLowerCase() === k.toLowerCase()) === i)
    .slice(0, SERP_KEYWORD_LIMIT);
}

/** Groups the results by site, leaving this website out, most keywords first. */
export function buildSerpCheck(
  ownDomain: string,
  country: string,
  looked: { keyword: string; results?: SerpResult[]; error?: string }[],
  checkedAt = new Date().toISOString(),
): SerpCheck {
  const byDomain = new Map<string, SerpCheck["domains"][number]>();
  const you: SerpCheck["you"] = [];
  for (const { keyword, results } of looked) {
    if (!results) continue;
    const own = results.filter((r) => sameSite(r.domain, ownDomain)).sort((a, b) => a.position - b.position)[0];
    you.push({ keyword, position: own?.position ?? null, url: own?.url ?? null });
    for (const r of results) {
      if (sameSite(r.domain, ownDomain)) continue;
      const entry = byDomain.get(r.domain) ?? { domain: r.domain, results: [] };
      // One row per keyword: the site's best page for it.
      const prior = entry.results.find((x) => x.keyword === keyword);
      if (!prior) entry.results.push({ keyword, position: r.position, url: r.url, title: r.title });
      else if (r.position < prior.position) Object.assign(prior, { position: r.position, url: r.url, title: r.title });
      byDomain.set(r.domain, entry);
    }
  }
  const best = (d: SerpCheck["domains"][number]) => Math.min(...d.results.map((r) => r.position));
  const domains = [...byDomain.values()]
    .sort((a, b) => b.results.length - a.results.length || best(a) - best(b) || a.domain.localeCompare(b.domain))
    .slice(0, SERP_DOMAIN_LIMIT);
  return {
    checkedAt,
    provider: "dataforseo",
    country,
    keywords: looked.filter((l) => l.results).map((l) => l.keyword),
    failed: looked.filter((l) => !l.results).map((l) => ({ keyword: l.keyword, reason: l.error ?? "The lookup failed." })),
    you,
    domains,
  };
}
