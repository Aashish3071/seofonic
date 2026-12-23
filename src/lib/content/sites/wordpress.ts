/**
 * WordPress, self-hosted or on a plan that allows application passwords.
 * Uses the built-in REST API with an application password, which the user
 * makes under Users → Profile → Application Passwords and can revoke there.
 */
import { baseAddress, callJson, SiteError, type Fetcher } from "./http";
import type { Secret, SiteConnector } from "./types";

const NAME = "WordPress";
const AUTH_HINT =
  "Check the username and the application password (in WordPress: Users → Profile → Application Passwords). If they are right, the host may be removing sign-in headers; ask it to allow the Authorization header.";

/** apiBase is either ".../wp-json/wp/v2" or ".../?rest_route=/wp/v2" for sites without pretty links. */
export function wpUrl(apiBase: string, path: string, query = ""): string {
  const joiner = apiBase.includes("?rest_route=") ? "&" : "?";
  return `${apiBase}${path}${query ? joiner + query : ""}`;
}

const auth = (s: Secret) => ({
  Authorization: "Basic " + Buffer.from(`${s.username}:${s.appPassword}`).toString("base64"),
});

interface WpUser {
  id?: number;
  slug?: string;
  name?: string;
  capabilities?: Record<string, boolean>;
}

async function me(apiBase: string, secret: Secret, fetcher: Fetcher): Promise<WpUser> {
  return callJson<WpUser>(fetcher, wpUrl(apiBase, "/users/me", "context=edit"), {
    name: NAME,
    authHint: AUTH_HINT,
    headers: auth(secret),
    userAddress: true,
  });
}

function canPublish(user: WpUser): boolean {
  // Older sites may not list capabilities; WordPress still checks on publish.
  return !user.capabilities || user.capabilities.publish_posts === true;
}

export const wordpress: SiteConnector = {
  kind: "wordpress",
  name: NAME,

  async connect(input, { fetcher }) {
    const site = baseAddress(input.siteUrl ?? "", { keepPath: true });
    const username = (input.username ?? "").trim();
    const appPassword = (input.appPassword ?? "").trim();
    if (!username) throw new SiteError("Add the WordPress username.");
    if (!appPassword) throw new SiteError("Add an application password. Your normal password won’t work.");
    const secret = { username, appPassword };
    let apiBase = `${site}/wp-json/wp/v2`;
    let user: WpUser;
    try {
      user = await me(apiBase, secret, fetcher);
    } catch (e) {
      // Sites without pretty links answer only on ?rest_route=.
      if (!(e instanceof SiteError) || e.status !== 404) throw e;
      apiBase = `${site}/?rest_route=/wp/v2`;
      try {
        user = await me(apiBase, secret, fetcher);
      } catch (again) {
        if (again instanceof SiteError && again.status === 404)
          throw new SiteError(`Seofonic couldn’t find the WordPress API at ${site}. Check the address, and that the REST API isn’t switched off by a plugin.`, 404);
        throw again;
      }
    }
    if (!canPublish(user))
      throw new SiteError(`The WordPress user ${username} can’t publish posts. Use an Author, Editor or Administrator.`);
    return {
      settings: { label: `WordPress at ${site.replace(/^https:\/\//, "")}, as ${user.slug || username}`, apiBase },
      secret,
    };
  },

  async publish(settings, secret, article, fetcher, existingId) {
    const fields = {
      title: article.title,
      content: article.html,
      excerpt: article.metaDescription,
      slug: article.slug,
      status: "publish",
    };
    const post = async (path: string) =>
      callJson<{ id?: number; link?: string }>(fetcher, wpUrl(settings.apiBase!, path), {
        name: NAME,
        authHint: AUTH_HINT,
        headers: auth(secret),
        body: fields,
        userAddress: true,
      });
    let res: { id?: number; link?: string };
    try {
      res = await post(existingId ? `/posts/${encodeURIComponent(existingId)}` : "/posts");
    } catch (e) {
      // The earlier post was deleted on the site: publish a new one.
      if (!existingId || !(e instanceof SiteError) || (e.status !== 404 && e.status !== 410)) throw e;
      res = await post("/posts");
    }
    if (res?.id === undefined || res.id === null) throw new SiteError("WordPress didn’t send back the new post’s id.");
    return { externalId: String(res.id), url: typeof res.link === "string" && /^https?:\/\//.test(res.link) ? res.link : null };
  },

  async unpublish(settings, secret, externalId, fetcher) {
    await callJson(fetcher, wpUrl(settings.apiBase!, `/posts/${encodeURIComponent(externalId)}`), {
      name: NAME,
      authHint: AUTH_HINT,
      headers: auth(secret),
      body: { status: "draft" },
      userAddress: true,
    });
  },

  async test(settings, secret, fetcher) {
    const user = await me(settings.apiBase!, secret, fetcher);
    if (!canPublish(user)) throw new SiteError("This WordPress user can no longer publish posts.");
    return `WordPress accepted the sign-in for ${user.slug || secret.username}.`;
  },
};

