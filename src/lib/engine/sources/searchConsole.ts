/**
 * Google Search Console, read with a service account the site owner added
 * as a user. Search Analytics rows are mapped to QueryDay. Google may still
 * change the last three days, so they're marked provisional and left out of
 * every rule.
 */
import { createSign } from "node:crypto";
import type { QueryDay } from "../model";
import { isBranded } from "../searchData";
import { addDays } from "../stats";

export const PROVISIONAL_DAYS = 3;
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

export function readServiceAccount(json: string | undefined): ServiceAccount | null {
  if (!json?.trim()) return null;
  try {
    const parsed = JSON.parse(json) as Partial<ServiceAccount>;
    return parsed.client_email && parsed.private_key
      ? { client_email: parsed.client_email, private_key: parsed.private_key.replace(/\\n/g, "\n") }
      : null;
  } catch {
    return null;
  }
}

const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64url");

/** A signed JWT for Google's token endpoint (RS256). */
export function serviceAccountJwt(sa: ServiceAccount, scope: string, nowSeconds = Math.floor(Date.now() / 1000)) {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: sa.client_email, scope, aud: TOKEN_URL, iat: nowSeconds, exp: nowSeconds + 3600 }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  return `${header}.${claims}.${signer.sign(sa.private_key).toString("base64url")}`;
}

export async function googleAccessToken(sa: ServiceAccount, scope = SCOPE): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: serviceAccountJwt(sa, scope),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (HTTP ${res.status}).`);
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) throw new Error("Google sign-in returned no token.");
  return data.access_token;
}

export interface GscRow {
  keys: string[];
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

/** Maps rows asked for with dimensions [date, query, page]. */
export function toQueryDays(rows: GscRow[], brandNames: string[]): QueryDay[] {
  const last = rows.reduce((m, r) => (r.keys[0] > m ? r.keys[0] : m), "");
  const firstProvisional = last ? addDays(last, -(PROVISIONAL_DAYS - 1)) : "";
  return rows
    .filter((r) => r.keys.length === 3 && r.impressions > 0)
    .map((r) => ({
      date: r.keys[0],
      query: r.keys[1],
      page: r.keys[2],
      clicks: r.clicks,
      impressions: r.impressions,
      position: r.position,
      branded: isBranded(r.keys[1], brandNames),
      provisional: r.keys[0] >= firstProvisional,
    }));
}

/** Search Console property: "sc-domain:example.com" or a URL-prefix property. */
export function propertyFor(domain: string, explicit?: string) {
  if (explicit?.trim()) return explicit.trim();
  return "sc-domain:" + domain.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
}

/** Reads every row in the date range, 25,000 at a time. */
export async function fetchQueryDays(params: {
  serviceAccountJson?: string;
  accessToken?: string;
  domain: string;
  property?: string;
  from: string;
  to: string;
  brandNames: string[];
  maxRows?: number;
}): Promise<QueryDay[]> {
  const sa = readServiceAccount(params.serviceAccountJson);
  if (!sa && !params.accessToken) throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON isn’t a valid service account key.");
  const token = params.accessToken ?? await googleAccessToken(sa!);
  const site = encodeURIComponent(propertyFor(params.domain, params.property));
  const rows: GscRow[] = [];
  const max = params.maxRows ?? 200_000;
  for (let startRow = 0; startRow < max; startRow += 25_000) {
    const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        startDate: params.from,
        endDate: params.to,
        dimensions: ["date", "query", "page"],
        type: "web",
        dataState: "all",
        rowLimit: 25_000,
        startRow,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 403)
      throw new Error("Check the selected property, Google account permissions and Search Console API access.");
    if (!res.ok) throw new Error(`Search Console answered HTTP ${res.status}.`);
    const page = ((await res.json()) as { rows?: GscRow[] }).rows ?? [];
    rows.push(...page);
    if (page.length < 25_000) break;
  }
  return toQueryDays(rows, params.brandNames);
}

/** The email users add in Search Console, or null when no valid key is set. */
export function serviceAccountEmail(json: string | undefined): string | null {
  return readServiceAccount(json)?.client_email ?? null;
}

/**
 * Asks Search Console for one row of the property, to see whether the
 * service account can read it. Never lists other properties.
 */
export async function checkPropertyAccess(params: {
  serviceAccountJson?: string;
  accessToken?: string;
  property: string;
  today: string;
  fetchFn?: typeof fetch;
}): Promise<{ ok: boolean; message: string }> {
  const sa = readServiceAccount(params.serviceAccountJson);
  if (!sa && !params.accessToken) return { ok: false, message: "The server’s Search Console key isn’t valid." };
  const doFetch = params.fetchFn ?? fetch;
  let token: string;
  try {
    token = params.accessToken ?? await googleAccessToken(sa!);
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const res = await doFetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(params.property)}/searchAnalytics/query`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: addDays(params.today, -30), endDate: params.today, rowLimit: 1, type: "web" }),
      signal: AbortSignal.timeout(15_000),
    },
  ).catch(() => null);
  if (!res) return { ok: false, message: "Search Console didn’t answer. Try again in a minute." };
  if (res.status === 403)
    return {
      ok: false,
      message: `Google denied access to ${params.property}. Check the property and account permissions.`,
    };
  if (res.status === 404) return { ok: false, message: `Search Console has no property called ${params.property}.` };
  if (!res.ok) return { ok: false, message: `Search Console answered HTTP ${res.status}.` };
  return { ok: true, message: `Seofonic can read ${params.property}.` };
}
