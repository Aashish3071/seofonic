import { randomUUID } from "node:crypto";
import type { KeywordRecord, WorkspaceState } from "@/lib/types";
import { pagesFor } from "@/lib/engine/collect";
import { configured } from "@/lib/engine/sources/env";
import { fetchKeywordIdeas, GEO } from "@/lib/engine/sources/googleAds";
import { contentWords } from "@/lib/engine/text";
import { onWorkspaceSite, workspaceOrigin } from "@/lib/site";
import { classifyIntent, classifyTailType, pageCovers, rescoreKeyword } from "./engine";

export const phraseKey = (s: string) => s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
const ignored = /^(privacy|refund|terms|contact|sign in|log in|cookie|copyright|report abuse|all rights reserved)\b/i;
const localised = /^\/[a-z]{2}(?:-[a-z]{2})?(?:\/|$)/i;

export async function discover(
  state: WorkspaceState, hostname: string, country: string,
  env: Record<string, string | undefined> = process.env, planner = fetchKeywordIdeas,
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
  for (const row of state.analysis?.search?.queries ?? []) {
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
            if (contentWords(phrase).length !== size || (brand && phrase.includes(brand))) continue;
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
        if (phrase === brand || phrase.split(" ").length > 10 || contentWords(phrase).length < 2) continue;
        add(phrase, "Website heading or title", page.url);
      }
    }
  }
  for (const [phrase, urls] of [...repeated].sort((a,b) => b[1].size - a[1].size)) {
    if (urls.size < 2) continue;
    const page = pages.find(p => urls.has(p.url) && pageCovers(phrase, [p]));
    add(phrase, "Repeated on " + urls.size + " pages", page?.url ?? null);
  }
  const enabled = configured("google_ads", env);
  let note = !country ? "Website and Search Console suggestions only. Select a country for Google estimates."
    : "Keyword Planner is not connected. Monthly search figures are unavailable.";
  if (country && GEO[country] && enabled) {
    try {
      // Only send the registered origin and public page phrases to the provider.
      const seeds = [...found.values()].filter(k => k.source === "site_crawl" && !k.branded && k.keyword.length <= 60)
        .slice(0, 8).map(k => k.keyword);
      const ideas = await planner({ seeds, url: workspaceOrigin(hostname, state.websiteDomain), country, language: "en", env });
      for (const idea of ideas) {
        if (idea.country !== country || idea.language !== "en") continue;
        const record = add(idea.keyword, "Keyword Planner", null);
        if (!record) continue;
        record.source = "google_ads_keyword_planner";
        record.market = country;
        record.avgMonthlySearches = idea.avgMonthlySearches;
        record.advertiserCompetition = idea.competition === "UNSPECIFIED" ? "UNKNOWN" : idea.competition;
        record.bidLow = idea.bidLow;
        record.bidHigh = idea.bidHigh;
        record.mappedUrl ??= pages.find(p => pageCovers(record.keyword, [p]))?.url ?? null;
      }
      note = "Google Keyword Planner · " + country + " · English. Monthly searches are estimates. Blank figures are unknown.";
    } catch {
      note = "Keyword Planner could not return estimates. You can still review phrases from your own data.";
    }
  }
  const items = [...found.values()].sort((a,b) => Number(b.cluster.startsWith("Repeated")) - Number(a.cluster.startsWith("Repeated"))).map(k => rescoreKeyword(k, pages))
    .sort((a, b) => (b.opportunityScore ?? -1) - (a.opportunityScore ?? -1)).slice(0, 30);
  return { items, note, createdAt: now, country };
}
