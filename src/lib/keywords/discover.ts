import { randomUUID } from "node:crypto";
import type { KeywordRecord, WorkspaceState } from "@/lib/types";
import { pagesFor } from "@/lib/engine/collect";
import { keywordProvider, phraseKey, research } from "@/lib/seo/keywords";
import type { KeywordProvider } from "@/lib/seo/keywords";
import { contentWords } from "@/lib/engine/text";
import { onWorkspaceSite, workspaceOrigin } from "@/lib/site";
import { classifyIntent, classifyTailType, pageCovers, rescoreKeyword } from "./engine";

export { phraseKey };
const ignored = /^(privacy|refund|terms|contact|sign in|log in|cookie|copyright|report abuse|all rights reserved)\b/i;
// Only filter inferred phrases. Keep actual queries exactly as reported.
function useful(text: string, fragment = false) {
  if (/^(?:we|our|you|before you|after you|the|look the|customers|sign up|start now)\b/.test(text)) return false;
  if (/\b(vs|should|could|would|isn|aren|don|can|yet|both|look|up|still|have|and|or|to)$/.test(text)) return false;
  return !fragment || !/\b(vs|should|could|would|isn|aren|don|still|have|need|more)\b/.test(text);
}
const localised = /^\/[a-z]{2}(?:-[a-z]{2})?(?:\/|$)/i;

export async function discover(
  state: WorkspaceState, hostname: string, country: string,
  env: Record<string, string | undefined> = process.env, planner?: KeywordProvider["read"],
) {
  const pages = pagesFor(state).filter(p => onWorkspaceSite(hostname, p.url) && !p.signals?.noindex);
  const found = new Map<string, KeywordRecord>();
  const saved = new Set(state.keywords.map(k => phraseKey(k.keyword)));
  const brand = phraseKey(state.organizationName);
  const now = new Date().toISOString();
  function add(text: string, origin: string, url: string | null, position: number | null = null) {
    const keyword = phraseKey(text);
    if (keyword.length < 2 || keyword.length > 160 || saved.has(keyword) || ignored.test(keyword)) return;
    const prior = found.get(keyword);
    if (prior) return prior;
    const record: KeywordRecord = {
      id: randomUUID(), keyword, tailType: classifyTailType(keyword), intent: classifyIntent(keyword),
      cluster: origin, mappedUrl: url, currentGscPosition: position,
      branded: !!brand && keyword.includes(brand), avgMonthlySearches: null,
      organicDifficultyEstimate: null, advertiserCompetition: "UNKNOWN", opportunityScore: null,
      confidence: "reduced", source: origin === "Search Console" ? "gsc" : "site_crawl", refreshedAt: now,
    };
    found.set(keyword, record);
    return record;
  }
  const search = state.analysis?.search;
  const candidates = [...(search?.queries ?? []), ...(search?.depth?.flatMap(b => b.rows) ?? [])];
  const seen = new Set<string>();
  for (const row of candidates.sort((a,b) => b.impressions - a.impressions)) {
    const pair = JSON.stringify([row.query, row.page]);
    if (seen.has(pair)) continue;
    seen.add(pair);
    if (onWorkspaceSite(hostname, row.page)) add(row.query, "Search Console", row.page, row.position);
  }
  const repeated = new Map<string, Set<string>>();
  for (const page of pages) {
    const path = new URL(page.url).pathname;
    // This first version uses English intent rules. Skip translated copies.
    if (localised.test(path) && !/^\/en(?:\/|$)/i.test(path)) continue;
    if (/^\/(privacy|terms|report|refund-policy|contact)(\/|$)/.test(path)) continue;
    const titles = [page.pageSummary.title, page.signals?.h1 ?? "", ...(page.signals?.headings ?? []).slice(0, 8)];
    // A phrase must occur on multiple distinct pages. Avoid menu and footer text.
    for (const line of [...titles, page.pageSummary.metaDescription ?? ""]) {
      for (const segment of line.split(/[|.,!?:;–—]/)) {
        const words = phraseKey(segment).match(/[\p{L}\p{N}-]+/gu) ?? [];
        for (const size of [2, 3]) {
          for (let i = 0; i + size <= words.length; i++) {
            const phrase = words.slice(i, i + size).join(" ");
            if (!useful(phrase,true) || contentWords(phrase).length !== size || (brand && phrase.includes(brand))) continue;
            const urls = repeated.get(phrase) ?? new Set<string>();
            urls.add(page.url);
            repeated.set(phrase, urls);
          }
        }
      }
    }
    for (const title of titles) {
      for (const part of title.split(/\s+[–—-]\s+|[,|:!?。]|\.(?=\s|[A-Z]|$)/u)) {
        const phrase = phraseKey(part);
        if (!useful(phrase) || phrase === brand || phrase.split(" ").length > 10 || contentWords(phrase).length < 2) continue;
        add(phrase, "Website heading or title", page.url);
      }
    }
  }
  const redundant = new Set<string>();
  for (const [longer, urls] of repeated) {
    const words = longer.split(" ");
    if (words.length !== 3 || urls.size < 2) continue;
    for (const shorter of [words.slice(0,2).join(" "), words.slice(1).join(" ")]) {
      const matches = repeated.get(shorter);
      if (matches?.size === urls.size && [...urls].every(url => matches.has(url))) redundant.add(shorter);
    }
  }
  const topics = new Set<string>();
  for (const [phrase, urls] of [...repeated].sort((a,b) => b[1].size - a[1].size)) {
    if (urls.size < 2 || redundant.has(phrase)) continue;
    for (const term of contentWords(phrase)) topics.add(term);
    const page = pages.find(p => urls.has(p.url) && pageCovers(phrase, [p]));
    add(phrase, "Repeated on " + urls.size + " pages", page?.url ?? null);
  }
  for (const [key, k] of found) {
    if (topics.size >= 4 && k.source === "site_crawl" && !contentWords(key).some(term => topics.has(term))) found.delete(key);
  }
  function priority(k: KeywordRecord) {
    if (k.source === "gsc") return 4;
    if (/^(how|what|which|why|when|where|should|can|does|do)\b|\bvs\b/.test(k.keyword)) return 3;
    if (k.cluster.startsWith("Repeated")) return 2;
    return 1;
  }
  const provider = keywordProvider(env, planner);
  let note = !country ? "Website and Search Console suggestions only. Select a country for monthly estimates."
    : "Monthly estimates are unavailable. These suggestions come from your website and any connected search data.";
  let estimatesRequested = false;
  if (country && provider) {
    try {
      // Only send the registered origin and public page phrases to the provider.
      const candidates = [...found.values()].filter(k => k.source === "site_crawl" && !k.branded && k.keyword.length <= 60)
        .sort((a,b) => priority(b) - priority(a))
        .slice(0, 30).map(k => k.keyword);
      const seeds = provider.id === "dataforseo" ? candidates : candidates.slice(0, 8);
      const ideas = await research(provider, { seeds, url: workspaceOrigin(hostname, state.websiteDomain), country, language: "en", env });
      // Related ideas may omit all our own phrases. Query public crawl phrases
      // only, in one bounded batch. Never forward private Search Console rows.
      estimatesRequested = true;
      if (provider.id === "google_ads") {
        const covered = new Set(ideas.filter(i => i.avgMonthlySearches !== null).map(i => phraseKey(i.keyword)));
        const missing = candidates.filter(k => !covered.has(k));
        if (missing.length) {
          const batch = await research(provider, { seeds: missing, country, language: "en", exact: true, env })
            .catch(() => { estimatesRequested = false; return []; });
          ideas.push(...batch.filter(i => missing.includes(phraseKey(i.keyword)) && i.avgMonthlySearches !== null));
        }
      }
      for (const idea of ideas) {
        if (idea.country !== country || idea.language !== "en") continue;
        const record = add(idea.keyword, provider.name, null);
        if (!record) continue;
        record.source = provider.id === "dataforseo" ? "dataforseo" : "google_ads_keyword_planner";
        record.organicDifficultyEstimate = idea.organicDifficultyEstimate ?? null;
        record.market = country;
        record.avgMonthlySearches = idea.avgMonthlySearches;
        record.advertiserCompetition = idea.competition === "UNSPECIFIED" ? "UNKNOWN" : idea.competition;
        record.bidLow = idea.bidLow;
        record.bidHigh = idea.bidHigh;
        record.mappedUrl ??= pages.find(p => pageCovers(record.keyword, [p]))?.url ?? null;
      }
      note = provider.name + " · " + country + " · English. Monthly searches are estimates. Blank figures are unknown.";
    } catch {
      note = "The research service could not return estimates. You can still review phrases from your own data.";
    }
  }
  const items = [...found.values()].sort((a,b) => priority(b) - priority(a)).map(k => rescoreKeyword(k, pages))
    .sort((a, b) => (b.opportunityScore ?? -1) - (a.opportunityScore ?? -1)).slice(0, 30);
  if (country && provider && !items.some(k => k.avgMonthlySearches !== null)) {
    note = estimatesRequested
      ? provider.name + " returned no monthly estimates for these phrases in " + country + ". Missing estimates do not mean zero searches."
      : "The research service could not return estimates. You can still review phrases from your own data.";
  }
  return { items, note, createdAt: now, country };
}
