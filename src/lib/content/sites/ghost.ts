/**
 * Ghost, on Ghost(Pro) or self-hosted. Uses the Admin API with a custom
 * integration's Admin API key (Ghost Admin → Settings → Integrations), which
 * the user can delete there at any time. Each request carries a short-lived
 * token signed with the key, as Ghost asks.
 */
import { createHmac } from "node:crypto";
import { baseAddress, callJson, SiteError, type Fetcher } from "./http";
import type { Secret, SiteArticle, SiteConnector } from "./types";

const NAME = "Ghost";
const AUTH_HINT =
  "Check the Admin API key: Ghost Admin → Settings → Integrations → your custom integration. Copy the Admin API key, not the Content API key.";

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64url");

/** The short-lived token Ghost's Admin API expects: HS256, five minutes, audience /admin/. */
export function ghostToken(adminKey: string, now = Date.now()): string {
  const [id, secret] = adminKey.split(":");
  if (!id || !secret || !/^[0-9a-f]+$/i.test(secret)) throw new SiteError("The Admin API key should look like two parts joined by a colon.");
  const iat = Math.floor(now / 1000);
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT", kid: id }));
  const body = b64url(JSON.stringify({ iat, exp: iat + 300, aud: "/admin/" }));
  const sig = createHmac("sha256", Buffer.from(secret, "hex")).update(`${head}.${body}`).digest("base64url");
  return `${head}.${body}.${sig}`;
}

const api = (base: string, path: string) => `${base}/ghost/api/admin${path}`;

function call<T>(fetcher: Fetcher, base: string, secret: Secret, path: string, init: { method?: string; body?: unknown } = {}) {
  return callJson<T>(fetcher, api(base, path), {
    name: NAME,
    authHint: AUTH_HINT,
    headers: { Authorization: `Ghost ${ghostToken(secret.adminKey)}` },
    userAddress: true,
    ...init,
  });
}

interface GhostPost {
  id?: string;
  url?: string;
  updated_at?: string;
}

const fieldsOf = (a: SiteArticle) => ({
  title: a.title,
  html: a.html,
  slug: a.slug,
  custom_excerpt: a.metaDescription.slice(0, 300),
  meta_title: a.seoTitle.slice(0, 300),
  meta_description: a.metaDescription.slice(0, 500),
});

async function current(fetcher: Fetcher, base: string, secret: Secret, id: string) {
  const res = await call<{ posts?: GhostPost[] }>(fetcher, base, secret, `/posts/${encodeURIComponent(id)}/`);
  const post = res?.posts?.[0];
  if (!post?.updated_at) throw new SiteError("Ghost didn’t send back the post.", 404);
  return post;
}

export const ghost: SiteConnector = {
  kind: "ghost",
  name: NAME,

  async connect(input, { fetcher }) {
    // People paste the admin address too: https://example.com/ghost/
    const typed = (input.adminUrl ?? "").trim().replace(/\/ghost\/?(#.*)?$/i, "");
    const apiBase = baseAddress(typed, { keepPath: true });
    const adminKey = (input.adminKey ?? "").trim();
    if (!adminKey) throw new SiteError("Add the Admin API key.");
    const secret = { adminKey };
    ghostToken(adminKey);
    try {
      await call(fetcher, apiBase, secret, "/posts/?limit=1&fields=id");
    } catch (e) {
      if (e instanceof SiteError && e.status === 404)
        throw new SiteError(`Seofonic couldn’t find Ghost’s Admin API at ${apiBase}. Use the API URL shown on the integration’s page.`, 404);
      throw e;
    }
    return { settings: { label: `Ghost at ${apiBase.replace(/^https:\/\//, "")}`, apiBase }, secret };
  },

  async publish(settings, secret, article, fetcher, existingId) {
    const base = settings.apiBase!;
    let res: { posts?: GhostPost[] } | null = null;
    if (existingId) {
      try {
        const post = await current(fetcher, base, secret, existingId);
        res = await call(fetcher, base, secret, `/posts/${encodeURIComponent(existingId)}/?source=html`, {
          method: "PUT",
          body: { posts: [{ ...fieldsOf(article), status: "published", updated_at: post.updated_at }] },
        });
      } catch (e) {
        // The earlier post was deleted in Ghost: publish a new one.
        if (!(e instanceof SiteError) || e.status !== 404) throw e;
      }
    }
    res ??= await call(fetcher, base, secret, "/posts/?source=html", {
      body: { posts: [{ ...fieldsOf(article), status: "published" }] },
    });
    const post = res?.posts?.[0];
    if (!post?.id) throw new SiteError("Ghost didn’t send back the new post’s id.");
    return { externalId: post.id, url: typeof post.url === "string" && /^https?:\/\//.test(post.url) ? post.url : null };
  },

  async unpublish(settings, secret, externalId, fetcher) {
    const base = settings.apiBase!;
    const post = await current(fetcher, base, secret, externalId);
    await call(fetcher, base, secret, `/posts/${encodeURIComponent(externalId)}/`, {
      method: "PUT",
      body: { posts: [{ status: "draft", updated_at: post.updated_at }] },
    });
  },

  async test(settings, secret, fetcher) {
    await call(fetcher, settings.apiBase!, secret, "/posts/?limit=1&fields=id");
    return "Ghost accepted the Admin API key.";
  },
};
