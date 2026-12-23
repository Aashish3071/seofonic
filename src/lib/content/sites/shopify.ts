/**
 * Shopify blog posts, through the Admin GraphQL API.
 *
 * Two ways to sign in, both made by the store owner in Shopify and revocable there:
 * - An app made in Shopify's Dev Dashboard and installed on the store: its
 *   client ID and secret. Seofonic swaps them for a 24-hour token on each use
 *   (the client credentials grant). This is the way for apps made since 2026.
 * - An Admin API access token (shpat_…) from a custom app made in the store
 *   admin before 2026.
 * The app needs the write_content scope (or write_online_store_pages).
 */
import { callJson, SiteError, type Fetcher } from "./http";
import type { Secret, Settings, SiteArticle, SiteConnector } from "./types";

const NAME = "Shopify";
export const SHOPIFY_API_VERSION = "2026-10";
const AUTH_HINT =
  "Check the app’s client ID and secret (Dev Dashboard → your app → Settings), or the Admin API access token, and that the app is installed on this store.";

/** The store's name from what was typed: "example", "example.myshopify.com" or its admin address. */
export function shopName(raw: string): string {
  const typed = raw.trim().toLowerCase().replace(/^https?:\/\//, "");
  const admin = typed.match(/^admin\.shopify\.com\/store\/([a-z0-9][a-z0-9-]*)/);
  if (admin) return admin[1];
  const host = typed.replace(/[/?#].*$/, "");
  const m = host.match(/^([a-z0-9][a-z0-9-]*)(\.myshopify\.com)?$/);
  if (!m) throw new SiteError("Use the store’s myshopify.com address, for example example.myshopify.com (Shopify admin → Settings → Domains).");
  return m[1];
}

const storeUrl = (shop: string, path: string) => `https://${shop}.myshopify.com${path}`;

async function accessToken(shop: string, secret: Secret, fetcher: Fetcher): Promise<string> {
  if (secret.accessToken) return secret.accessToken;
  const res = await callJson<{ access_token?: string }>(fetcher, storeUrl(shop, "/admin/oauth/access_token"), {
    name: NAME,
    authHint: AUTH_HINT,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: secret.clientId, client_secret: secret.clientSecret }),
  });
  if (!res?.access_token) throw new SiteError(`Shopify didn’t give a token. ${AUTH_HINT}`);
  return res.access_token;
}

async function gql<T>(shop: string, secret: Secret, fetcher: Fetcher, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const token = await accessToken(shop, secret, fetcher);
  const res = await callJson<{ data?: T; errors?: { message?: string; extensions?: { code?: string } }[] }>(
    fetcher,
    storeUrl(shop, `/admin/api/${SHOPIFY_API_VERSION}/graphql.json`),
    { name: NAME, authHint: AUTH_HINT, headers: { "X-Shopify-Access-Token": token }, body: { query, variables } },
  );
  const err = res?.errors?.[0];
  if (err) {
    const denied = err.extensions?.code === "ACCESS_DENIED" || /access denied/i.test(err.message ?? "");
    throw new SiteError(
      denied
        ? "Shopify says the app can’t write blog posts. Give it the write_content scope in the Dev Dashboard, release the new version and approve it on the store."
        : `Shopify answered with an error: ${(err.message ?? "unknown").slice(0, 200)}`,
      denied ? 403 : null,
    );
  }
  if (!res?.data) throw new SiteError("Shopify sent back nothing Seofonic could read.");
  return res.data;
}

interface UserError {
  message?: string;
  code?: string;
}
interface ArticlePayload {
  article?: { id?: string; handle?: string; blog?: { handle?: string } } | null;
  userErrors?: UserError[];
}

function check(payload: ArticlePayload | undefined, what: string) {
  const e = payload?.userErrors?.[0];
  if (e) throw new SiteError(`Shopify didn’t ${what}: ${(e.message ?? e.code ?? "unknown").slice(0, 200)}`, e.code === "NOT_FOUND" ? 404 : null);
  if (!payload?.article?.id) throw new SiteError(`Shopify didn’t ${what}.`);
  return payload.article;
}

const FIELDS = "article { id handle blog { handle } } userErrors { field message code }";

const input = (a: SiteArticle) => ({ title: a.title, handle: a.slug, body: a.html, summary: a.metaDescription, isPublished: true });

const liveUrl = (settings: Settings, article: NonNullable<ArticlePayload["article"]>) =>
  settings.publicBase && article.handle
    ? `${settings.publicBase}/blogs/${article.blog?.handle ?? settings.blogHandle}/${article.handle}`
    : null;

export const shopify: SiteConnector = {
  kind: "shopify",
  name: NAME,

  async connect(fields, { fetcher }) {
    const shop = shopName(fields.store ?? "");
    const token = (fields.accessToken ?? "").trim();
    const clientId = (fields.clientId ?? "").trim();
    const clientSecret = (fields.clientSecret ?? "").trim();
    let secret: Secret;
    if (clientId || clientSecret) {
      if (!clientId || !clientSecret) throw new SiteError("Add both the app’s client ID and its client secret.");
      secret = { clientId, clientSecret };
    } else if (token) secret = { accessToken: token };
    else throw new SiteError("Add the app’s client ID and secret, or an Admin API access token.");
    const data = await gql<{
      shop?: { name?: string; primaryDomain?: { url?: string } };
      blogs?: { nodes?: { id: string; title?: string; handle?: string }[] };
      currentAppInstallation?: { accessScopes?: { handle: string }[] };
    }>(
      shop,
      secret,
      fetcher,
      "{ shop { name primaryDomain { url } } blogs(first: 50) { nodes { id title handle } } currentAppInstallation { accessScopes { handle } } }",
    );
    const scopes = data.currentAppInstallation?.accessScopes?.map((s) => s.handle);
    if (scopes && !scopes.includes("write_content") && !scopes.includes("write_online_store_pages"))
      throw new SiteError("The app can’t write blog posts yet. Give it the write_content scope, release the new version and approve it on the store.");
    const blogs = data.blogs?.nodes ?? [];
    const asked = (fields.blog ?? "").trim().toLowerCase();
    let blog = asked ? blogs.find((b) => b.title?.toLowerCase() === asked || b.handle?.toLowerCase() === asked) : undefined;
    if (asked && !blog) throw new SiteError(`This store has no blog called “${fields.blog!.trim()}”. It has: ${blogs.map((b) => b.title).join(", ") || "none"}.`);
    if (!blog) {
      if (!blogs.length) throw new SiteError("This store has no blog yet. Add one in Shopify (Online Store → Blog posts → Manage blogs), then connect again.");
      if (blogs.length > 1) throw new SiteError(`Type which blog articles go into. This store has: ${blogs.map((b) => b.title).join(", ")}.`);
      blog = blogs[0];
    }
    const primary = data.shop?.primaryDomain?.url?.replace(/\/+$/, "");
    return {
      settings: {
        label: `Shopify store ${data.shop?.name ?? shop}, blog ${blog.title ?? blog.handle}`,
        shop,
        blogId: blog.id,
        blogHandle: blog.handle,
        authorName: data.shop?.name ?? shop,
        publicBase: primary && /^https:\/\//.test(primary) ? primary : `https://${shop}.myshopify.com`,
      },
      secret,
    };
  },

  async publish(settings, secret, article, fetcher, existingId) {
    const shop = settings.shop!;
    if (existingId) {
      try {
        const data = await gql<{ articleUpdate?: ArticlePayload }>(
          shop,
          secret,
          fetcher,
          `mutation($id: ID!, $article: ArticleUpdateInput!) { articleUpdate(id: $id, article: $article) { ${FIELDS} } }`,
          { id: existingId, article: input(article) },
        );
        const updated = check(data.articleUpdate, "update the post");
        return { externalId: updated.id!, url: liveUrl(settings, updated) };
      } catch (e) {
        // The earlier post was deleted in Shopify: publish a new one.
        if (!(e instanceof SiteError) || e.status !== 404) throw e;
      }
    }
    const data = await gql<{ articleCreate?: ArticlePayload }>(
      shop,
      secret,
      fetcher,
      `mutation($article: ArticleCreateInput!) { articleCreate(article: $article) { ${FIELDS} } }`,
      { article: { ...input(article), blogId: settings.blogId, author: { name: settings.authorName ?? shop } } },
    );
    const created = check(data.articleCreate, "publish the post");
    return { externalId: created.id!, url: liveUrl(settings, created) };
  },

  async unpublish(settings, secret, externalId, fetcher) {
    const data = await gql<{ articleUpdate?: ArticlePayload }>(
      settings.shop!,
      secret,
      fetcher,
      `mutation($id: ID!, $article: ArticleUpdateInput!) { articleUpdate(id: $id, article: $article) { ${FIELDS} } }`,
      { id: externalId, article: { isPublished: false } },
    );
    check(data.articleUpdate, "hide the post");
  },

  async test(settings, secret, fetcher) {
    const data = await gql<{ shop?: { name?: string } }>(settings.shop!, secret, fetcher, "{ shop { name } }");
    return `Shopify accepted the sign-in for ${data.shop?.name ?? settings.shop}.`;
  },
};
