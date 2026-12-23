/**
 * Google Analytics 4 for one website, read with the owner's own Google grant.
 *
 * It reuses the Search Console OAuth client and encryption key, but asks for
 * its own scope (analytics.readonly) and keeps its grant in its own table, so
 * one consent never stands in for the other.
 *
 * Only this website's traffic is shown: a property counts only when one of
 * its web streams is on the website's domain, and every report is filtered
 * to hosts on that domain, so a property that measures several sites still
 * shows this one alone. Figures are Google's own; nothing is estimated.
 */
import { addDays } from "@/lib/engine/stats";
import { adminClient } from "@/lib/store/admin";
import type { AnalyticsChoice, AnalyticsReport, AnalyticsRow, GoogleAnalyticsSettings, WorkspaceState } from "@/lib/types";
import { consoleConfig, exchange, open, seal } from "./console";

export const analyticsScope = "https://www.googleapis.com/auth/analytics.readonly";
export const analyticsCallbackPath = "/api/analytics/callback";
export const analyticsCookie = "__Host-sf-analytics";
const table = "seofonic_analytics_connections";
const ADMIN = "https://analyticsadmin.googleapis.com/v1beta";
const DATA = "https://analyticsdata.googleapis.com/v1beta";
/** Days read, ending yesterday: Google is still processing today. */
export const ANALYTICS_DAYS = 28;
const PAGE_ROWS = 50;
/** Properties checked for a matching web stream, at most. */
const MAX_PROPERTIES = 40;

type Fetch = typeof fetch;
type Config = NonNullable<ReturnType<typeof consoleConfig>>;

/** The website's root domain: lower case, no scheme, no www, no path. */
export function rootDomain(domain: string) {
  return domain.replace(/^https?:\/\//i, "").replace(/\/.*$/, "").replace(/:\d+$/, "").replace(/^www\./i, "").toLowerCase();
}

/** True when `host` is the root domain or one of its subdomains. */
export function onDomain(host: string, root: string) {
  const h = host.toLowerCase().replace(/\.$/, "");
  return !!root && (h === root || h.endsWith("." + root));
}

/** A regular expression that matches the root domain and its subdomains, for Google's hostName filter. */
export function hostPattern(root: string) {
  return "^(.+\\.)?" + root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
}

export const isProperty = (p: unknown): p is string => typeof p === "string" && /^properties\/\d{1,20}$/.test(p);

/** Turn a Google error into plain words, without echoing anything Google sent back. */
function problem(status: number, what: string) {
  if (status === 401) return Error("Google access ended. Reconnect Google Analytics.");
  if (status === 403) return Error(`Your Google account can't read ${what}. Check your access in Google Analytics, then reconnect.`);
  if (status === 404) return Error(`Google Analytics couldn't find ${what}.`);
  if (status === 429) return Error("Google Analytics is limiting requests right now. Try again in an hour.");
  return Error(`Google Analytics didn't answer (HTTP ${status}). Try again later.`);
}

async function getJson(url: string, token: string, what: string, fetchFn: Fetch) {
  const res = await fetchFn(url, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw problem(res.status, what);
  return res.json();
}

interface StreamList { dataStreams?: { type?: string; webStreamData?: { defaultUri?: string } }[] }

/** The property's web streams on this website's domain. */
export async function streamsOnDomain(token: string, property: string, root: string, fetchFn: Fetch = fetch) {
  if (!isProperty(property)) throw Error("That isn't a Google Analytics property.");
  const data = (await getJson(`${ADMIN}/${property}/dataStreams?pageSize=50`, token, "that property", fetchFn)) as StreamList;
  return (data.dataStreams ?? [])
    .filter((s) => s.type === "WEB_DATA_STREAM" && s.webStreamData?.defaultUri)
    .map((s) => s.webStreamData!.defaultUri!)
    .filter((uri) => {
      try {
        return onDomain(new URL(/^https?:\/\//i.test(uri) ? uri : "https://" + uri).hostname, root);
      } catch {
        return false;
      }
    });
}

interface Summaries {
  accountSummaries?: { displayName?: string; propertySummaries?: { property?: string; displayName?: string }[] }[];
  nextPageToken?: string;
}

/**
 * Every Google Analytics 4 property the connected account can read that has
 * a web stream on this website's domain.
 */
export async function matchingProperties(token: string, domain: string, fetchFn: Fetch = fetch): Promise<AnalyticsChoice[]> {
  const root = rootDomain(domain);
  const all: { property: string; name: string }[] = [];
  let pageToken = "";
  for (let page = 0; page < 5; page++) {
    const q = new URLSearchParams({ pageSize: "200", ...(pageToken ? { pageToken } : {}) });
    const data = (await getJson(`${ADMIN}/accountSummaries?${q}`, token, "your Analytics accounts", fetchFn)) as Summaries;
    for (const account of data.accountSummaries ?? [])
      for (const p of account.propertySummaries ?? [])
        if (isProperty(p.property))
          all.push({ property: p.property, name: [account.displayName, p.displayName].filter(Boolean).join(" · ") || p.property });
    pageToken = data.nextPageToken ?? "";
    if (!pageToken) break;
  }
  const choices: AnalyticsChoice[] = [];
  const list = all.slice(0, MAX_PROPERTIES);
  for (let i = 0; i < list.length; i += 8) {
    const found = await Promise.all(list.slice(i, i + 8).map((p) =>
      streamsOnDomain(token, p.property, root, fetchFn).then((s) => s, () => [] as string[])));
    found.forEach((streams, j) => streams.length && choices.push({ ...list[i + j], stream: streams[0] }));
  }
  return choices;
}

/* ---------- Reports ---------- */

const METRICS = ["sessions", "engagedSessions", "keyEvents", "totalRevenue"].map((name) => ({ name }));

type Filter = Record<string, unknown>;
const hostFilter = (pattern: string): Filter => ({
  filter: { fieldName: "hostName", stringFilter: { matchType: "FULL_REGEXP", value: pattern, caseSensitive: false } },
});
const organicFilter: Filter = {
  filter: { fieldName: "sessionDefaultChannelGroup", stringFilter: { matchType: "EXACT", value: "Organic Search" } },
};

/** The three reports Seofonic reads in one batch: channels, organic landing pages, all landing pages. */
export function reportRequests(root: string, from: string, to: string) {
  const pattern = hostPattern(root);
  const base = { dateRanges: [{ startDate: from, endDate: to }], metrics: METRICS, keepEmptyRows: false };
  const bySessions = [{ metric: { metricName: "sessions" }, desc: true }];
  return [
    { ...base, dimensions: [{ name: "sessionDefaultChannelGroup" }], dimensionFilter: hostFilter(pattern), orderBys: bySessions, limit: 30 },
    {
      ...base, dimensions: [{ name: "landingPage" }], orderBys: bySessions, limit: PAGE_ROWS,
      dimensionFilter: { andGroup: { expressions: [hostFilter(pattern), organicFilter] } },
    },
    { ...base, dimensions: [{ name: "landingPage" }], dimensionFilter: hostFilter(pattern), orderBys: bySessions, limit: PAGE_ROWS },
  ];
}

interface GaReport {
  rows?: { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] }[];
  metadata?: { currencyCode?: string; samplingMetadatas?: unknown[] };
}

const n = (v: string | undefined) => {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? x : 0;
};

/** Rows of one report. A missing figure reads as 0, which is what Google means by leaving it out. */
export function toRows(report: GaReport | undefined): AnalyticsRow[] {
  return (report?.rows ?? []).map((r) => ({
    name: r.dimensionValues?.[0]?.value ?? "(not set)",
    sessions: n(r.metricValues?.[0]?.value),
    engagedSessions: n(r.metricValues?.[1]?.value),
    keyEvents: n(r.metricValues?.[2]?.value),
    revenue: n(r.metricValues?.[3]?.value),
  }));
}

export async function fetchReport(opts: {
  token: string; property: string; propertyName: string; domain: string; today: string; fetchFn?: Fetch;
}): Promise<AnalyticsReport> {
  const { token, property, today, fetchFn = fetch } = opts;
  if (!isProperty(property)) throw Error("That isn't a Google Analytics property.");
  const root = rootDomain(opts.domain);
  const to = addDays(today, -1);
  const from = addDays(today, -ANALYTICS_DAYS);
  const res = await fetchFn(`${DATA}/${property}:batchRunReports`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ requests: reportRequests(root, from, to) }),
    cache: "no-store", signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw problem(res.status, "that property's reports");
  const data = (await res.json()) as { reports?: GaReport[] };
  const reports = data.reports ?? [];
  return {
    property,
    propertyName: opts.propertyName,
    from, to,
    fetchedAt: new Date().toISOString(),
    currency: reports.find((r) => r.metadata?.currencyCode)?.metadata?.currencyCode ?? null,
    hostPattern: hostPattern(root),
    channels: toRows(reports[0]),
    organicPages: toRows(reports[1]),
    allPages: toRows(reports[2]),
    sampled: reports.some((r) => (r.metadata?.samplingMetadatas?.length ?? 0) > 0),
  };
}

/** Read the chosen property's report and keep it with the website. */
export async function readReport(row: { hostname: string; state: WorkspaceState }, token: string, property: string, fetchFn: Fetch = fetch) {
  const ga: GoogleAnalyticsSettings = { ...row.state.googleAnalytics };
  const checkedAt = new Date().toISOString();
  try {
    // Checked every time: the property's streams can change after it was chosen.
    if (!(await streamsOnDomain(token, property, rootDomain(row.hostname), fetchFn)).length)
      throw Error(`That property no longer has a web stream on ${row.hostname}. Choose another.`);
    const name = ga.choices?.find((c) => c.property === property)?.name ?? ga.propertyName ?? property;
    const report = await fetchReport({ token, property, propertyName: name, domain: row.hostname, today: checkedAt.slice(0, 10), fetchFn });
    const visits = report.channels.reduce((sum, c) => sum + c.sessions, 0);
    row.state.googleAnalytics = {
      ...ga, property, propertyName: name, checkedAt, ok: true, report,
      message: visits ? "Read Google Analytics" : `Connected. Google Analytics recorded no visits to ${row.hostname} in these dates.`,
    };
  } catch (e) {
    // The last good report stays, marked by the failed check.
    row.state.googleAnalytics = { ...ga, property, checkedAt, ok: false, message: (e as Error).message };
  }
}

/* ---------- The stored grant ---------- */

const context = (id: string) => JSON.stringify([id, "analytics"]);

export function analyticsConfig() {
  return consoleConfig();
}

/** Save the grant for one website, or remove it when `refresh` is absent. */
export async function saveAnalyticsGrant(id: string, property: string, refresh?: string) {
  const db = adminClient();
  const config = analyticsConfig();
  if (!db || !config) throw Error("Google Analytics setup is incomplete.");
  const store = db.from(table);
  const { error } = refresh
    ? await store.upsert({ workspace_id: id, property, ciphertext: seal(refresh, config.key, context(id)) })
    : await store.delete().eq("workspace_id", id);
  if (error) throw Error("Could not save the Google Analytics connection.");
}

/** Change which property a saved grant reads. */
export async function setAnalyticsProperty(id: string, property: string) {
  const db = adminClient();
  if (!db) throw Error("Google Analytics setup is incomplete.");
  const { error } = await db.from(table).update({ property }).eq("workspace_id", id);
  if (error) throw Error("Could not save the Google Analytics property.");
}

/**
 * The saved grant for one website: null when there is none. With `checkOnly`
 * it only says whether one exists. Otherwise it returns a fresh access token
 * and the property the server saved.
 */
export async function analyticsGrant(id: string, checkOnly = false) {
  const config = analyticsConfig();
  const db = adminClient();
  if (!config || !db) return null;
  const { data, error } = await db.from(table).select("property,ciphertext").eq("workspace_id", id).maybeSingle();
  if (error) throw Error("Google Analytics storage is unavailable.");
  if (!data) return null;
  if (checkOnly) return { property: data.property as string, token: "" };
  let refresh: string;
  try {
    refresh = open(data.ciphertext, config.key, context(id));
  } catch {
    throw Error("Reconnect Google Analytics for this website.");
  }
  const token = (await accessToken(config, refresh)).access_token;
  return { property: data.property as string, token, refresh };
}

export function accessToken(config: Config, refresh: string) {
  return exchange(config, { grant_type: "refresh_token", refresh_token: refresh }, analyticsScope, "Analytics");
}

/** Ask Google to end the grant. Best effort: the stored copy is removed either way. */
export async function revoke(token: string, fetchFn: Fetch = fetch) {
  await fetchFn("https://oauth2.googleapis.com/revoke", {
    method: "POST", body: new URLSearchParams({ token }), signal: AbortSignal.timeout(10000),
  }).catch(() => undefined);
}
