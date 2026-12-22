/**
 * FR-020: the admin panel's figures, worked out from rows the server read.
 * Pure functions, so they can be tested without a database. Nothing here
 * reads a website's content (audits, keywords, articles); only counts,
 * dates and the background crawl's status.
 */
import { caps, limitsFor, type Operation } from "@/lib/store/limits";
import { visibleCrawl } from "@/lib/crawler/lifecycle";
import type { CrawlRun } from "@/lib/types";

type Env = Record<string, string | undefined>;

export type UsageRow = { scope: string; operation: string; day: string; used: number };
export type SiteRow = {
  id: string;
  owner_id: string;
  hostname: string;
  created_at: string;
  trial_end: string;
  crawl: CrawlRun | null;
  checked_at: string | null;
};

export const OPERATION_LABELS: Record<Operation, string> = {
  crawl: "Website checks and crawls",
  analysis: "Analysis runs",
  keywords: "Keyword lookups",
  assistant: "Assistant messages",
  content: "AI briefs and drafts",
  visibility: "AI answer checks",
  audit: "Free page checks",
  onboarding: "New websites added",
  competitors: "Competitor checks",
};

export function utcDay(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}
export function daysBack(n: number, now = Date.now()) {
  return utcDay(now - n * 86_400_000);
}

/**
 * Today's use of each operation for everyone against its daily cap, the
 * last seven days' total, and every website, person or visitor that used
 * up its own daily allowance today (the first sign of abuse).
 */
export function summarizeUsage(rows: UsageRow[], env: Env = process.env, now = Date.now()) {
  const today = utcDay(now);
  const weekStart = daysBack(6, now);
  const ops = Object.keys(caps) as Operation[];
  const operations = ops.map((op) => {
    const { each, all } = limitsFor(op, env);
    const mine = rows.filter((r) => r.operation === op && r.scope === "*");
    return {
      operation: op,
      label: OPERATION_LABELS[op],
      today: mine.find((r) => r.day === today)?.used ?? 0,
      week: mine.filter((r) => r.day >= weekStart && r.day <= today).reduce((n, r) => n + r.used, 0),
      capAll: all,
      capEach: each,
    };
  });
  const atLimit = rows
    .filter((r) => r.day === today && r.scope !== "*" && (caps as Record<string, unknown>)[r.operation])
    .filter((r) => r.used >= limitsFor(r.operation as Operation, env).each)
    .map((r) => ({ scope: r.scope, operation: r.operation as Operation, used: r.used }));
  return { operations, atLimit };
}

/** What a usage scope stands for: a website, a person or an anonymous visitor. */
export function scopeLabel(
  scope: string,
  sites: Map<string, string>,
  people: Map<string, string>,
) {
  if (scope.startsWith("public:")) return "A visitor who isn’t signed in";
  return sites.get(scope) ?? people.get(scope) ?? "A deleted website or account";
}

/** Background crawls across every website, with the most recent failures. */
export function crawlHealth(sites: SiteRow[], now = Date.now()) {
  const counts = { running: 0, done: 0, failed: 0, never: 0 };
  const failures: { hostname: string; at: string; message: string }[] = [];
  for (const s of sites) {
    const crawl = visibleCrawl(s.crawl ?? undefined, now);
    if (!crawl) counts.never++;
    else if (crawl.status === "failed") {
      counts.failed++;
      failures.push({
        hostname: s.hostname,
        at: crawl.finishedAt ?? crawl.startedAt ?? crawl.requestedAt,
        message: crawl.message ?? "No reason was recorded.",
      });
    } else if (crawl.status === "done") counts.done++;
    else counts.running++;
  }
  failures.sort((a, b) => (a.at < b.at ? 1 : -1));
  return { counts, failures: failures.slice(0, 20) };
}

/**
 * Which server settings are filled in. Only whether each is set, never its
 * value. "needed" says what stops working without it.
 */
export const SETUP_KEYS: { keys: string[]; label: string; needed: string; any?: boolean }[] = [
  { keys: ["SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY"], any: true, label: "Supabase secret key", needed: "Daily limits, the weekly re-run, scheduled publishing and this panel." },
  { keys: ["CRON_SECRET"], label: "Cron secret", needed: "The weekly re-run, scheduled publishing, report and alert emails." },
  { keys: ["RESEND_API_KEY", "EMAIL_FROM"], label: "Resend email sending", needed: "Weekly and monthly reports and alerts by email." },
  { keys: ["TRIGGER_SECRET_KEY"], label: "Trigger.dev secret key", needed: "The 100-page background crawler." },
  { keys: ["FREEMODEL_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY", "ANTHROPIC_API_KEY"], any: true, label: "An AI model key", needed: "AI briefs, drafts, the assistant and the analysis writer." },
  { keys: ["GOOGLE_SERVICE_ACCOUNT_JSON"], label: "Search Console service account", needed: "Clicks, impressions and positions." },
  { keys: ["GOOGLE_ADS_CUSTOMER_ID", "GOOGLE_ADS_CLIENT_ID", "GOOGLE_ADS_CLIENT_SECRET", "GOOGLE_ADS_REFRESH_TOKEN"], label: "Google Ads Keyword Planner", needed: "Search volume for keywords." },
  { keys: ["PAGESPEED_API_KEY"], label: "PageSpeed Insights key", needed: "A lab speed test on every analysis." },
  { keys: ["CRUX_API_KEY"], label: "Chrome UX Report key", needed: "Real-visitor speed." },
  { keys: ["GOOGLE_CLIENT_ID"], label: "Google sign-in client", needed: "The Continue with Google button." },
];

export function setupChecks(env: Env = process.env) {
  return SETUP_KEYS.map((s) => {
    const filled = s.keys.filter((k) => !!env[k]?.trim());
    return {
      label: s.label,
      keys: s.keys,
      needed: s.needed,
      any: !!s.any,
      set: s.any ? filled.length > 0 : filled.length === s.keys.length,
      missing: s.any ? (filled.length ? [] : s.keys) : s.keys.filter((k) => !filled.includes(k)),
    };
  });
}
