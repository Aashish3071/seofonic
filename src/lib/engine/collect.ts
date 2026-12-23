/**
 * Stage 1: collect. Builds the Dataset for one workspace from what it has
 * stored and from each connected source. A source that isn't connected, or
 * fails, is recorded as such and adds no data; the rules that need it then
 * say they couldn't run, and why.
 */
import { aiProvider, generateWithGateway } from "@/lib/llm/gateway";
import type { AuditReport, WorkspaceState } from "@/lib/types";
import type { Writer } from "./drafts";
import type { AiAnswer, Dataset, KeywordIdea, LabResult, ListingCheck, QueryDay, Site, SourceState } from "./model";
import { fromScans } from "./sources/aiAnswers";
import { configured, notConnected } from "./sources/env";
import { keywordProvider, research, type KeywordProvider } from "@/lib/seo/keywords";
import { fetchLab } from "./sources/pagespeed";
import { connection, consoleConfig } from "@/lib/seo/console";
import { fetchQueryDays } from "./sources/searchConsole";
import { addDays } from "./stats";
import { hostOf } from "./text";
import { mappedPage } from "@/lib/keywords/engine";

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
    ...(state.competitors ?? []).filter((c) => c.type === "business").map((c) => ({ name: c.name?.trim() || hostOf(c.domain), domain: hostOf(c.domain) })),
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
const pathKey = (url: string) => {
  try {
    const u = new URL(url);
    return (u.pathname.replace(/\/+$/, "") || "/") + u.search;
  } catch {
    return url;
  }
};

/**
 * The pages the engine reads: the latest whole-site check, home page first,
 * with any newer single-page check taking the place of the same page.
 * Without a whole-site check, the single latest check alone.
 */
export function pagesFor(state: WorkspaceState): AuditReport[] {
  const site = (state.siteCheck?.pages ?? []).filter(hasAudit);
  const latest = hasAudit(state.latestAudit) ? state.latestAudit : null;
  if (!site.length) return latest ? [latest] : [];
  if (!latest) return site;
  const i = site.findIndex((p) => pathKey(p.url) === pathKey(latest.url));
  if (i === -1) return [...site, latest];
  if (latest.crawledAt <= site[i].crawledAt) return site;
  return site.map((p, j) => (j === i ? latest : p));
}

/**
 * The Search Console property this website may read. The service account is
 * shared by every Seofonic user, so a property counts only when it belongs
 * to the website's own domain: never another site's.
 */
export function allowedProperty(domain: string, wanted: string | undefined): string | null {
  const root = domain.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "").toLowerCase();
  if (!root) return null;
  const w = wanted?.trim();
  if (!w) return "sc-domain:" + root;
  if (/^sc-domain:/i.test(w)) return w.slice(10).toLowerCase() === root ? "sc-domain:" + root : null;
  try {
    const u = new URL(w);
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    return /^https?:$/.test(u.protocol) && host === root ? u.origin + "/" : null;
  } catch {
    return null;
  }
}

/**
 * The property to read: the one set for this website, else the server-wide
 * SEARCH_CONSOLE_PROPERTY when it is this website's, else the domain property.
 * Null when the one set for this website belongs to another domain.
 */
export function propertyFor(domain: string, state: Pick<WorkspaceState, "searchConsole">, env: Env): string | null {
  const own = state.searchConsole?.property?.trim();
  if (own) return allowedProperty(domain, own);
  return allowedProperty(domain, env.SEARCH_CONSOLE_PROPERTY) ?? allowedProperty(domain, undefined);
}

export interface CollectOptions {
  workspaceId?: string;
  today: string;
  /**
   * Whether the user proved they control the domain (DNS record). Search
   * Console is read only then, because the service account is shared and
   * a property could otherwise be read by someone who doesn't own the site.
   */
  ownershipVerified?: boolean;
  env?: Env;
  /** For tests: replace network calls. */
  fetchers?: {
    queryDays?: typeof fetchQueryDays;
    keywordIdeas?: KeywordProvider["read"];
    lab?: typeof fetchLab;
  };
}

export async function collectDataset(state: WorkspaceState, opts: CollectOptions): Promise<Dataset> {
  const env = opts.env ?? process.env;
  const now = new Date().toISOString();
  const site = siteFrom(state);
  const sources: SourceState[] = [];
  const pages = pagesFor(state);
  sources.push(
    pages.length
      ? { source: "crawl", status: "connected", fetchedAt: pages.map((p) => p.crawledAt).sort().pop()! }
      : { source: "crawl", status: "not_enough_data", reason: "Run a website check first." },
  );

  // Start the PageSpeed lab test now; it runs while the other sources are read.
  const signals = pages[0]?.signals;
  const speed = signals?.fieldData ?? null;
  const slowForVisitors = !!speed && (["lcp", "inp", "cls"] as const).some((k) => speed[k]?.rating === "poor");
  const labKey = env.PAGESPEED_API_KEY?.trim() || undefined;
  const labRun: Promise<{ result: LabResult } | { error: string }> | null =
    pages[0] && (slowForVisitors || labKey)
      ? (opts.fetchers?.lab ?? fetchLab)(pages[0].url, labKey).then(
          (result) => ({ result }),
          (e: unknown) => ({ error: e instanceof Error ? e.message : "PageSpeed Insights couldn’t be read." }),
        )
      : null;

  // Search Console: the last 60 days, and the same weeks a year earlier for rule T5.
  let searchProperty: string | undefined;
  let queryDays: QueryDay[] = [];
  const oauth = opts.workspaceId && consoleConfig(env);
  if (!oauth && !configured("search_console", env)) sources.push(notConnected("search_console"));
  else if (!site.domain) sources.push({ source: "search_console", status: "error", reason: "Add the website address first." });
  else if (!opts.ownershipVerified)
    sources.push({
      source: "search_console",
      status: "not_connected",
      reason: "Verify that you own this website first.",
      howToConnect:
        "Add the DNS record shown at the top of the workspace. Seofonic reads Search Console only for websites their owner has verified.",
    });
  else if (!propertyFor(site.domain, state, env))
    sources.push({
      source: "search_console",
      status: "error",
      reason: "The Search Console property set for this website belongs to another domain. Change it on the Connections page.",
    });
  else {
    const get = opts.fetchers?.queryDays ?? fetchQueryDays;
    try {
      const names = [site.brandName, ...site.brandAliases];
      const property = propertyFor(site.domain, state, env)!;
      const accessToken = oauth ? await connection(opts.workspaceId!, property) : null;
      if (!accessToken && !configured("search_console",env)) throw Error("Connect Google Search Console in Connections.");
      const base = { accessToken: accessToken ?? undefined, serviceAccountJson: env.GOOGLE_SERVICE_ACCOUNT_JSON!, domain: site.domain, property, brandNames: names };
      searchProperty = property;
      const recent = await get({ ...base, from: addDays(opts.today, -60), to: opts.today });
      const finished = recent.some(r => !r.provisional && r.impressions > 0);
      const yearAgo = !finished ? [] : await get({ ...base, from: addDays(opts.today, -364 - 35), to: addDays(opts.today, -364 + 2) }).catch(() => []);
      queryDays = [...recent, ...yearAgo.map((r) => ({ ...r, provisional: false }))];
      sources.push(
        finished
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

  const provider = keywordProvider(env, opts.fetchers?.keywordIdeas);
  const source = provider?.id ?? (env.SEO_KEYWORD_PROVIDER === "dataforseo" ? "dataforseo" : "google_ads");
  let keywords: KeywordIdea[] = [];
  const market = state.discovery?.country || site.country;
  const chosen = new Map(state.keywords.filter(k => !k.market || k.market === market).map((k) => [k.keyword.toLowerCase().trim(), k]));
  if (!provider) sources.push(notConnected(source));
  else if (!chosen.size) sources.push({ source, status: "not_enough_data", reason: "Add the keywords you care about first." });
  else {
    try {
      const ideas = await research(provider, { exact: true, seeds: [...chosen.values()].map((k) => k.keyword), country: market, language: site.language, env, today: opts.today });
      keywords = ideas.map((i) => {
        const mine = chosen.get(i.keyword.toLowerCase().trim());
        return mine ? { ...i, relevant: true, mappedPage: mappedPage(mine) } : i;
      });
      sources.push(ideas.length ? { source, status: "connected", fetchedAt: now } :
        { source, status: "not_enough_data", reason: "No estimates for these phrases in this market." });
    } catch (e) {
      sources.push({ source, status: "error", reason: (e as Error).message });
    }
  }

  // Real-visitor speed comes with the website check.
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

  // Lab tests explain why a page is slow (rule T7) and, when Google has no
  // real-visitor data, show how a slow phone sees it (rule T8). With a
  // PageSpeed key they run on every analysis; without one, only when real
  // visitors already find the site slow. The test was started above, next to
  // the other sources, so it doesn't add to the wait.
  let lab: LabResult[] = [];
  let labError: string | null = null;
  if (labRun) {
    const outcome = await labRun;
    if ("result" in outcome) lab = [outcome.result];
    else labError = outcome.error;
  }
  sources.push(
    lab.length
      ? { source: "pagespeed", status: "connected", fetchedAt: lab[0].fetchedAt }
      : labError
        ? { source: "pagespeed", status: "error", reason: labError }
        : {
            source: "pagespeed",
            status: "not_enough_data",
            reason: pages.length
              ? "Runs only when real visitors find the site slow. Add PAGESPEED_API_KEY in Vercel to test on every analysis."
              : "Run a website check first.",
          },
  );

  for (const source of sources) {
    if (source.status === "error") console.error("seo.integration_failed", { workspaceId: opts.workspaceId, source: source.source });
  }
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
    ...(state.siteCheck?.crossPage
      ? { crossPage: state.siteCheck.crossPage, crossPageCheckedAt: state.siteCheck.checkedAt }
      : {}),
    searchProperty,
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
  if (!aiProvider(env)) return null;
  return {
    async write(system, user) {
      const res = await generateWithGateway({ systemPrompt: system, userPrompt: user }).catch(() => null);
      // The offline fallback isn't a model, so it never counts as a draft.
      return res && res.provider !== "local-deterministic" ? res.text : null;
    },
  };
}
