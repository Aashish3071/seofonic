/**
 * PRD FR-012: publishing to any kind of site.
 *
 * Two ways, both honest about what happened:
 * - Webhook: Seofonic sends the approved article as signed JSON to an https
 *   address the user controls (their CMS, Zapier, Make, a serverless
 *   function). It counts as published only when the site answers 2xx, and
 *   the live address is shown only after Seofonic opens it on the user's
 *   own domain.
 * - Manual: the user copies or downloads the article, posts it themselves,
 *   and gives Seofonic the address, which is opened and checked the same way.
 * No post id or address is ever made up.
 */
import { createHmac, randomBytes } from "node:crypto";
import { safeFetchHtml } from "@/lib/crawler/audit";
import { validatePublicCrawlUrl } from "@/lib/crawler/ssrf";
import { sameSite } from "@/lib/engine/text";
import type { ArticleRecord, PublishingDestination, WorkspaceState } from "@/lib/types";
import { markdownToHtml } from "./markdown";
import { assertPublishable, findArticle, markPublished, markPublishFailed, markWithdrawn, WorkflowError } from "./workflow";
import { decide } from "@/lib/agent/modes";

export const WEBHOOK_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 64 * 1024;

export const newSecret = () => "whsec_" + randomBytes(24).toString("base64url");

/** The signature a site checks: HMAC-SHA256 of "timestamp.body" with the shared secret. */
export function signature(secret: string, timestamp: string, body: string): string {
  return "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

/** An id the site can use to ignore a repeat of the same delivery. */
export function deliveryId(article: ArticleRecord, event: string): string {
  return `${article.id}:${event}:${(article.versions ?? []).length}:${article.updatedAt}`;
}

export type WebhookEvent = "article.publish" | "article.unpublish" | "test";

export function webhookPayload(state: WorkspaceState, article: ArticleRecord | null, event: WebhookEvent, id: string, at: string) {
  return {
    event,
    deliveryId: id,
    sentAt: at,
    site: state.websiteDomain,
    article: article && {
      id: article.id,
      title: article.title,
      seoTitle: article.seoTitle,
      metaDescription: article.metaDescription,
      slug: article.slug,
      primaryKeyword: article.primaryKeyword,
      publishDate: article.scheduledDate,
      bodyMarkdown: article.bodyMarkdown,
      bodyHtml: markdownToHtml(article.bodyMarkdown),
      // The site's own id, when it sent one back on publish.
      externalId: article.publication?.externalId ?? null,
    },
  };
}

/** Checks a webhook address before it's saved or used. */
export async function checkWebhookUrl(raw: string): Promise<URL> {
  if (!/^https:\/\//i.test(raw.trim())) throw new Error("The address must start with https://.");
  return validatePublicCrawlUrl(raw.trim());
}

export interface WebhookResult {
  ok: boolean;
  status: number | null;
  message: string;
  /** What the site sent back, when it was JSON with these fields. */
  url: string | null;
  externalId: string | null;
}

async function readLimited(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_RESPONSE_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    size += value.length;
  }
  reader.cancel().catch(() => {});
  return Buffer.concat(chunks).toString("utf8").slice(0, MAX_RESPONSE_BYTES);
}

/** Sends one signed request. Redirects are not followed, so the address can't be bounced elsewhere. */
export async function sendWebhook(
  destination: PublishingDestination,
  payload: ReturnType<typeof webhookPayload>,
  fetcher: typeof fetch = fetch,
): Promise<WebhookResult> {
  const fail = (message: string, status: number | null = null): WebhookResult => ({
    ok: false,
    status,
    message,
    url: null,
    externalId: null,
  });
  if (destination.kind !== "webhook" || !destination.webhookUrl || !destination.secret)
    return fail("No webhook address is set.");
  let target: URL;
  try {
    target = await checkWebhookUrl(destination.webhookUrl);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "The webhook address isn’t allowed.");
  }
  const body = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.parse(payload.sentAt) / 1000));
  let res: Response;
  try {
    res = await fetcher(target.toString(), {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "SeofonicPublisher/1.0 (+https://www.seofonic.com)",
        "X-Seofonic-Event": payload.event,
        "X-Seofonic-Delivery": payload.deliveryId,
        "X-Seofonic-Timestamp": timestamp,
        "X-Seofonic-Signature": signature(destination.secret, timestamp, body),
      },
      body,
    });
  } catch (e) {
    const timedOut = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return fail(timedOut ? "Your site didn’t answer within 15 seconds." : "Seofonic couldn’t reach the webhook address.");
  }
  if (res.status >= 300 && res.status < 400)
    return fail(`Your site answered with a redirect (${res.status}). Use the final address instead.`, res.status);
  if (res.status < 200 || res.status >= 300) return fail(`Your site answered with an error (${res.status}).`, res.status);
  let url: string | null = null;
  let externalId: string | null = null;
  const text = await readLimited(res).catch(() => "");
  try {
    const json = JSON.parse(text) as { url?: unknown; id?: unknown };
    if (typeof json.url === "string" && /^https?:\/\//i.test(json.url)) url = json.url;
    if (typeof json.id === "string" || typeof json.id === "number") externalId = String(json.id).slice(0, 200);
  } catch {
    // A plain 2xx with no JSON is still a success.
  }
  return { ok: true, status: res.status, message: `Your site accepted it (${res.status}).`, url, externalId };
}

/**
 * Opens a reported live address and confirms it's a working page on the
 * user's own site. Returns the final address, or why it couldn't be confirmed.
 */
export async function confirmLive(
  state: WorkspaceState,
  url: string,
  fetchPage: typeof safeFetchHtml = safeFetchHtml,
): Promise<{ ok: true; url: string } | { ok: false; message: string }> {
  if (!sameSite(url, state.websiteDomain))
    return { ok: false, message: `That address isn’t on ${state.websiteDomain}.` };
  try {
    const page = await fetchPage(url);
    if (page.statusCode !== 200) return { ok: false, message: `The page answered with ${page.statusCode}, not 200.` };
    if (!sameSite(page.finalUrl, state.websiteDomain))
      return { ok: false, message: `The page redirects off ${state.websiteDomain}.` };
    return { ok: true, url: page.finalUrl };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Seofonic couldn’t open the page." };
  }
}

/** The state as a browser may see it: the webhook secret is never sent to the page. */
export function publicState<T extends WorkspaceState>(state: T): T {
  if (state.crawl && "checkpoint" in state.crawl) {
    const crawl = { ...state.crawl };
    delete crawl.checkpoint;
    state = { ...state, crawl };
  }
  if (!state.publishing?.secret) return state;
  return { ...state, publishing: { ...state.publishing, secret: undefined } };
}

/**
 * Sends an approved article to the user's webhook and records what happened.
 * Published only on a 2xx answer; the live address is kept only once it
 * opens on the user's own site.
 */
export async function publishByWebhook(
  state: WorkspaceState,
  articleId: string,
  actor: string,
  now: Date,
  deps: {
    fetcher?: typeof fetch;
    fetchPage?: typeof safeFetchHtml;
    /** Why it is being sent: a person pressed Publish (default), or its date came. */
    via?: "person" | "schedule";
  } = {},
): Promise<{ ok: boolean; message: string }> {
  const article = assertPublishable(state, articleId);
  // The agent mode is checked here, where the article leaves Seofonic, so no
  // route or job can send what the mode forbids.
  const allowed = decide(state, deps.via === "schedule" ? "publish_scheduled" : "publish_now", { article });
  if (!allowed.allowed) throw new WorkflowError(allowed.reason, 403);
  const destination = state.publishing;
  const at = now.toISOString();
  if (destination?.kind !== "webhook" || !destination.webhookUrl)
    return { ok: false, message: "Set a webhook address under “Where articles go” first." };
  const id = deliveryId(article, "publish");
  const result = await sendWebhook(destination, webhookPayload(state, article, "article.publish", id, at), deps.fetcher);
  if (!result.ok) {
    markPublishFailed(state, articleId, result.message, at);
    return { ok: false, message: result.message };
  }
  let url: string | null = null;
  let note: string | undefined;
  if (result.url) {
    const live = await confirmLive(state, result.url, deps.fetchPage);
    if (live.ok) url = live.url;
    else note = `Your site sent back ${result.url}, but Seofonic couldn’t confirm it: ${live.message}`;
  } else note = "Your site accepted the article but didn’t send back its address.";
  markPublished(state, articleId, {
    method: "webhook",
    url,
    externalId: result.externalId,
    deliveryId: id,
    at,
    by: actor,
    ...(note ? { note } : {}),
  });
  return { ok: true, message: url ? `Live at ${url}` : result.message };
}

/** Asks the user's site to take an article down. Recorded only on a 2xx answer. */
export async function unpublishByWebhook(
  state: WorkspaceState,
  articleId: string,
  now: Date,
  { fetcher, confirmed = false }: { fetcher?: typeof fetch; confirmed?: boolean } = {},
): Promise<{ ok: boolean; message: string }> {
  const article = findArticle(state, articleId);
  if (article.state !== "published" || !article.publication) return { ok: false, message: "This article isn’t live." };
  const allowed = decide(state, "unpublish", { article, confirmed });
  if (!allowed.allowed) throw new WorkflowError(allowed.reason, 403);
  const destination = state.publishing;
  if (destination?.kind !== "webhook" || !destination.webhookUrl)
    return { ok: false, message: "No webhook address is set. Take the post down on your site, then mark it as taken down." };
  const at = now.toISOString();
  const result = await sendWebhook(
    destination,
    webhookPayload(state, article, "article.unpublish", deliveryId(article, "unpublish"), at),
    fetcher,
  );
  if (!result.ok) return { ok: false, message: result.message };
  markWithdrawn(state, articleId, at);
  return { ok: true, message: "Your site accepted the request to take it down." };
}
