/**
 * One way to call a site builder's API: a time limit, no redirects (so a
 * request can't be bounced elsewhere), a cap on what is read back, and
 * plain messages when the builder says no.
 */
import { validatePublicCrawlUrl } from "@/lib/crawler/ssrf";

export const SITE_TIMEOUT_MS = 15_000;
const MAX_BYTES = 512 * 1024;

/** A failure the person can act on. The message is shown as is. */
export class SiteError extends Error {
  constructor(
    message: string,
    readonly status: number | null = null,
  ) {
    super(message);
    this.name = "SiteError";
  }
}

export type Fetcher = typeof fetch;

export const USER_AGENT = "SeofonicPublisher/1.0 (+https://www.seofonic.com)";

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks).toString("utf8");
}

/** The builder's own words for an error, when it sent some, cut short. */
export function apiMessage(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const pick = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
  const fromList = (v: unknown) =>
    Array.isArray(v) && v.length && typeof v[0] === "object" && v[0]
      ? pick((v[0] as Record<string, unknown>).message) ?? pick((v[0] as Record<string, unknown>).context)
      : null;
  const text = pick(b.message) ?? pick(b.msg) ?? fromList(b.errors) ?? pick(b.error) ?? pick(b.code);
  return text ? text.replace(/<[^>]*>/g, "").slice(0, 200) : null;
}

export interface CallOptions {
  method?: string;
  headers?: Record<string, string>;
  /** Sent as JSON unless it is already a string or URLSearchParams. */
  body?: unknown;
  /** The builder's name, for messages. */
  name: string;
  /** What to say when the builder refuses the sign-in details. */
  authHint: string;
  /** An address the person typed (WordPress, Ghost): checked so it can't point inside a private network. */
  userAddress?: boolean;
}

/** Calls an API and returns its JSON. Throws SiteError with a plain message on any failure. */
export async function callJson<T = unknown>(fetcher: Fetcher, url: string, o: CallOptions): Promise<T> {
  let target = url;
  if (o.userAddress) {
    try {
      target = (await validatePublicCrawlUrl(url)).toString();
    } catch (e) {
      throw new SiteError(e instanceof Error ? e.message : "That address isn’t allowed.");
    }
    if (!target.startsWith("https://")) throw new SiteError("The address must start with https://.");
  }
  const body =
    o.body === undefined
      ? undefined
      : typeof o.body === "string" || o.body instanceof URLSearchParams
        ? o.body
        : JSON.stringify(o.body);
  let res: Response;
  try {
    res = await fetcher(target, {
      method: o.method ?? (body === undefined ? "GET" : "POST"),
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(SITE_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
        ...(body !== undefined && !(o.body instanceof URLSearchParams) && typeof o.body !== "string"
          ? { "Content-Type": "application/json" }
          : {}),
        ...o.headers,
      },
      body,
    });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    throw new SiteError(timedOut ? `${o.name} didn’t answer within 15 seconds.` : `Seofonic couldn’t reach ${o.name}.`);
  }
  if (res.status >= 300 && res.status < 400) {
    const to = res.headers.get("location");
    throw new SiteError(
      `${o.name} answered with a redirect (${res.status})${to ? ` to ${to.slice(0, 200)}` : ""}. Use the final address instead.`,
      res.status,
    );
  }
  const text = await readLimited(res).catch(() => "");
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (res.status === 401 || res.status === 403)
    throw new SiteError(`${o.name} refused the sign-in details (${res.status}). ${o.authHint}`, res.status);
  if (res.status === 429) throw new SiteError(`${o.name} asked Seofonic to slow down (429). Try again in a minute.`, 429);
  if (res.status < 200 || res.status >= 300) {
    const said = apiMessage(json);
    throw new SiteError(`${o.name} answered with an error (${res.status})${said ? `: ${said}` : "."}`, res.status);
  }
  if (json === null && text.trim()) throw new SiteError(`${o.name} sent back something Seofonic couldn’t read.`, res.status);
  return json as T;
}

/** A clean https base address from what a person typed, with no path, query or trailing slash unless kept. */
export function baseAddress(raw: string, { keepPath = false }: { keepPath?: boolean } = {}): string {
  const typed = raw.trim();
  if (!typed) throw new SiteError("Add the site’s address.");
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
  } catch {
    throw new SiteError("That doesn’t look like a web address.");
  }
  if (url.protocol !== "https:") throw new SiteError("The address must start with https://.");
  if (url.username || url.password) throw new SiteError("Leave the sign-in details out of the address.");
  const path = keepPath ? url.pathname.replace(/\/+$/, "") : "";
  return `https://${url.host.toLowerCase()}${path}`;
}

/** Drops a first-line "# Title" from a body, since every builder shows the title itself. */
export function bodyWithoutTitle(markdown: string): string {
  const lines = markdown.replace(/^\s+/, "").split("\n");
  return /^#\s+\S/.test(lines[0] ?? "") ? lines.slice(1).join("\n").replace(/^\s+/, "") : markdown;
}
