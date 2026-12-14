/**
 * Stage 1: collect. Builds the Dataset for one workspace from what it has
 * stored and from each connected source. A source that isn't connected, or
 * fails, is recorded as such and adds no data; the rules that need it then
 * say they couldn't run, and why.
 */
import { generateWithGateway } from "@/lib/llm/gateway";
import type { AuditReport, WorkspaceState } from "@/lib/types";
import type { Writer } from "./drafts";
import type { AiAnswer, Dataset, KeywordIdea, LabResult, ListingCheck, QueryDay, Site, SourceState } from "./model";
import { fromScans } from "./sources/aiAnswers";
import { configured, notConnected } from "./sources/env";
import { fetchKeywordIdeas } from "./sources/googleAds";
import { fetchLab } from "./sources/pagespeed";
import { fetchQueryDays } from "./sources/searchConsole";
import { addDays } from "./stats";
import { hostOf } from "./text";

type Env = Record<string, string | undefined>;

const COUNTRIES: [RegExp, string][] = [
  [/\bindia\b|\bIN\b/i, "IN"],
  [/united kingdom|\bUK\b|england|scotland|wales/i, "GB"],
  [/united states|\bUSA?\b/i, "US"],
  [/australia/i, "AU"],
  [/canada/i, "CA"],
];
export const countryOf = (locale: string) => COUNTRIES.find(([re]) => re.test(locale))?.[1] ?? "";

/** Stored workspace data the engine reads beyond the original WorkspaceState. */
export interface EngineState {
  aiAnswers?: AiAnswer[];
  listings?: ListingCheck[];
}

export function siteFrom(state: WorkspaceState): Site {
  const brand = state.businessProfile.find((f) => f.key === "brand_name")?.value?.trim() || state.organizationName;
  const scanCompetitors = (state.scans ?? []).flatMap((s) => s.project.competitors.split(","));
  const competitors = [
    ...state.competitors.filter((c) => c.type === "business").map((c) => ({ name: hostOf(c.domain), domain: hostOf(c.domain) })),
    ...scanCompetitors.map((n) => n.trim()).filter(Boolean).map((name) => ({ name })),
  ];
  return {
    domain: hostOf(state.websiteDomain),
    brandName: brand,
    brandAliases: state.organizationName && state.organizationName !== brand ? [state.organizationName] : [],
    competitors: [...new Map(competitors.map((c) => [c.name.toLowerCase(), c])).values()],
    country: countryOf(state.marketLocale),
    language: "en",
    profile: state.businessProfile,
  };
}

const hasAudit = (a: AuditReport | undefined) => !!a && !!a.url && a.checks.length > 0;

export interface CollectOptions {
  today: string;
  env?: Env;
  /** For tests: replace network calls. */
  fetchers?: {
    queryDays?: typeof fetchQueryDays;
    keywordIdeas?: typeof fetchKeywordIdeas;
    lab?: typeof fetchLab;
  };
}

export async function collectDataset(state: WorkspaceState, opts: CollectOptions): Promise<Dataset> {
  const env = opts.env ?? process.env;
  const now = new Date().toISOString();
  const site = siteFrom(state);
  const sources: SourceState[] = [];
  const pages = hasAudit(state.latestAudit) ? [state.latestAudit] : [];
  sources.push(
    pages.length
      ? { source: "crawl", status: "connected", fetchedAt: state.latestAudit.crawledAt }
      : { source: "crawl", status: "not_enough_data", reason: "Run a website check first." },
  );

  // Search Console: the last 60 days, and the same weeks a year earlier for rule T5.
  let queryDays: QueryDay[] = [];
  if (!configured("search_console", env)) sources.push(notConnected("search_console"));
  else if (!site.domain) sources.push({ source: "search_console", status: "error", reason: "Add the website address first." });
  else {
    const get = opts.fetchers?.queryDays ?? fetchQueryDays;
    try {
      const names = [site.brandName, ...site.brandAliases];
      const base = { serviceAccountJson: env.GOOGLE_SERVICE_ACCOUNT_JSON!, domain: site.domain, property: env.SEARCH_CONSOLE_PROPERTY, brandNames: names };
      const recent = await get({ ...base, from: addDays(opts.today, -60), to: opts.today });
      const yearAgo = await get({ ...base, from: addDays(opts.today, -364 - 35), to: addDays(opts.today, -364 + 2) }).catch(() => []);
      queryDays = [...recent, ...yearAgo.map((r) => ({ ...r, provisional: false }))];
      sources.push(
        queryDays.length
          ? { source: "search_console", status: "connected", fetchedAt: now }
          : { source: "search_console", status: "not_enough_data", reason: "Search Console has no search data for this site yet." },
      );
    } catch (e) {
      sources.push({ source: "search_console", status: "error", reason: (e as Error).message });
    }
  }
  // Google's generative AI report isn't available through the API yet.
  sources.push({
    source: "search_console_ai",
    status: "not_connected",
    reason: "Google’s AI Overview report can’t be read automatically yet.",
    howToConnect: "Seofonic will add an import for Search Console’s generative AI report.",
  });

  // Google Ads: ideas around the keywords the user added. Only those keywords count as relevant.
  let keywords: KeywordIdea[] = [];
  const chosen = new Map(state.keywords.map((k) => [k.keyword.toLowerCase().trim(), k]));
  if (!configured("google_ads", env)) sources.push(notConnected("google_ads"));
  else if (!chosen.size) sources.push({ source: "google_ads", status: "not_enough_data", reason: "Add the keywords you care about first." });
  else {
    const get = opts.fetchers?.keywordIdeas ?? fetchKeywordIdeas;
    try {
      const ideas = await get({ seeds: [...chosen.values()].map((k) => k.keyword), country: site.country, language: site.language, env, today: opts.today });
      keywords = ideas.map((i) => {
        const mine = chosen.get(i.keyword.toLowerCase().trim());
        return mine ? { ...i, relevant: true, mappedPage: mine.mappedUrl } : i;
      });
      sources.push({ source: "google_ads", status: "connected", fetchedAt: now });
    } catch (e) {
      sources.push({ source: "google_ads", status: "error", reason: (e as Error).message });
    }
  }

  // Real-visitor speed comes with the website check.
  const signals = pages[0]?.signals;
  const speedStatus = signals?.fieldDataStatus ?? (configured("crux", env) ? "no_data" : "not_configured");
  sources.push(
    speedStatus === "ok"
      ? { source: "crux", status: "connected", fetchedAt: pages[0]!.crawledAt }
      : speedStatus === "not_configured"
        ? notConnected("crux")
        : speedStatus === "no_data"
          ? { source: "crux", status: "not_enough_data", reason: "Google doesn’t have enough real Chrome visits to this site yet." }
          : { source: "crux", status: "error", reason: "Google’s speed data couldn’t be read." },
  );

  // Lab tests explain why a page is slow. With a PageSpeed key they run on every
  // check; without one they run only when real visitors already find it slow.
  let lab: LabResult[] = [];
  const speed = signals?.fieldData ?? null;
  const slowForVisitors = !!speed && (["lcp", "inp", "cls"] as const).some((k) => speed[k]?.rating === "poor");
  if (pages[0] && (slowForVisitors || !!env.PAGESPEED_API_KEY?.trim())) {
    const result = await (opts.fetchers?.lab ?? fetchLab)(pages[0].url, env.PAGESPEED_API_KEY).catch(() => null);
    if (result) lab = [result];
  }
  sources.push(
    lab.length
      ? { source: "pagespeed", status: "connected", fetchedAt: lab[0].fetchedAt }
      : { source: "pagespeed", status: "not_enough_data", reason: "Runs after a website check, or when real visitors find the site slow." },
  );

  const fromChatGpt = fromScans(state.scans ?? [], site);
  const answers = [...fromChatGpt.answers, ...(state.aiAnswers ?? [])];
  sources.push(
    answers.length
      ? { source: "ai_sampling", status: "connected", fetchedAt: answers.map((a) => a.runAt).sort().pop()! }
      : configured("ai_sampling", env)
        ? { source: "ai_sampling", status: "not_enough_data", reason: "No AI answers sampled yet." }
        : notConnected("ai_sampling"),
  );

  return {
    site,
    asOf: opts.today,
    sources,
    pages,
    queryDays,
    keywords,
    prompts: fromChatGpt.prompts,
    answers,
    aiReport: [],
    speed,
    speedStatus,
    lab,
    listings: state.listings ?? [],
  };
}

/** The AI model that writes drafts, or null when no AI key is set. */
export function gatewayWriter(env: Env = process.env): Writer | null {
  if (!env.GEMINI_API_KEY?.trim() && !env.OPENAI_API_KEY?.trim() && !env.ANTHROPIC_API_KEY?.trim()) return null;
  return {
    async write(system, user) {
      const res = await generateWithGateway({ systemPrompt: system, userPrompt: user }).catch(() => null);
      // The offline fallback isn't a model, so it never counts as a draft.
      return res && res.provider !== "local-deterministic" ? res.text : null;
    },
  };
}
