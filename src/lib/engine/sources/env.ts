/**
 * Which data sources are switched on, read from Vercel environment variables.
 * A source without its keys answers "not connected" with what to add; it
 * never answers with numbers.
 */
import type { SourceId } from "../metric";
import type { SourceState } from "../model";

type Env = Record<string, string | undefined>;

export const SOURCE_ENV: Record<
  Exclude<SourceId, "search_console_ai" | "crawl" | "profile">,
  { required: string[]; optional?: string[]; howToConnect: string; switchesOn: string }
> = {
  search_console: {
    required: ["GOOGLE_SERVICE_ACCOUNT_JSON"],
    howToConnect:
      "Create a Google Cloud service account, add its email as a user on the site in Search Console, and add its JSON key in Vercel.",
    switchesOn: "Clicks, impressions and positions; your own click-rate curve; rules T1 to T5 and the check after a fix.",
  },
  dataforseo: {
    required: ["DATAFORSEO_LOGIN", "DATAFORSEO_PASSWORD"],
    howToConnect: "Keyword estimates are unavailable. You can still save phrases.",
    switchesOn: "Monthly search estimates and organic ranking difficulty.",
  },
  google_ads: {
    required: [
      "GOOGLE_ADS_CUSTOMER_ID",
      "GOOGLE_ADS_CLIENT_ID",
      "GOOGLE_ADS_CLIENT_SECRET",
      "GOOGLE_ADS_REFRESH_TOKEN",
    ],
    optional: ["GOOGLE_ADS_LOGIN_CUSTOMER_ID", "GOOGLE_ADS_API_VERSION"],
    howToConnect:
      "Keyword estimates are unavailable. You can still save phrases.",
    switchesOn: "Monthly search volume and competition as estimates, for finding pages you don’t have yet (rule T3).",
  },
  crux: {
    required: ["CRUX_API_KEY"],
    howToConnect: "Create a Google Cloud API key with the Chrome UX Report API turned on.",
    switchesOn: "Real-visitor speed from Chrome users (rule T7).",
  },
  pagespeed: {
    required: [],
    optional: ["PAGESPEED_API_KEY"],
    howToConnect:
      "Without a key, a lab test runs only when real visitors find the site slow. A Google Cloud key with the PageSpeed Insights API runs one on every analysis.",
    switchesOn:
      "Lab tests that explain why a page is slow (rule T7), and a lab-only speed check while Google has no real-visitor data (rule T8). They never change a score.",
  },
  ai_sampling: {
    required: ["SEO_SCAN_TOKEN"],
    optional: ["OPENAI_API_KEY", "GEMINI_API_KEY"],
    howToConnect:
      "Add OPENAI_API_KEY for ChatGPT answers and GEMINI_API_KEY for Gemini answers, with SEO_SCAN_TOKEN to allow sampling runs.",
    switchesOn: "Sampled AI answer rates with ranges (rules A4 and A5). AI-written drafts need only FREEMODEL_API_KEY, OPENAI_API_KEY or GEMINI_API_KEY; sampling still needs the official keys, because it measures what ChatGPT and Gemini themselves answer.",
  },
};

export function configured(id: keyof typeof SOURCE_ENV, env: Env = process.env): boolean {
  const spec = SOURCE_ENV[id];
  const ok = spec.required.every((k) => !!env[k]?.trim());
  if (id === "ai_sampling") return ok && (!!env.OPENAI_API_KEY?.trim() || !!env.GEMINI_API_KEY?.trim());
  return ok;
}

export function notConnected(id: keyof typeof SOURCE_ENV, reason?: string): SourceState {
  const spec = SOURCE_ENV[id];
  return {
    source: id,
    status: "not_connected",
    reason: reason ?? "Not connected yet.",
    howToConnect: spec.howToConnect,
    envVars: [...spec.required, ...(spec.optional ?? [])],
  };
}

/** One state per source, from the environment alone, before any call is made. */
export function sourceStatesFromEnv(env: Env = process.env, now = new Date().toISOString()): SourceState[] {
  return (Object.keys(SOURCE_ENV) as (keyof typeof SOURCE_ENV)[]).filter(id => id !== (env.SEO_KEYWORD_PROVIDER === "dataforseo" ? "google_ads" : "dataforseo")).map((id) =>
    (configured(id, env) && (id !== "google_ads" || !env.SEO_KEYWORD_PROVIDER || env.SEO_KEYWORD_PROVIDER === id)) || id === "pagespeed"
      ? { source: id, status: "connected" as const, fetchedAt: now }
      : notConnected(id),
  );
}
