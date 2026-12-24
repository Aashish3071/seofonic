/**
 * Webflow CMS, through the Data API v2. The user makes a site API token
 * (Site settings → Apps & integrations → API access) with read and write
 * access to CMS and read access to Sites, and can delete it there. Articles
 * become items in the site's blog collection and go live straight away.
 */
import { sameSite } from "@/lib/engine/text";
import { callJson, SiteError, type Fetcher } from "./http";
import type { Secret, Settings, SiteArticle, SiteConnector } from "./types";

const NAME = "Webflow";
const API = "https://api.webflow.com/v2";
const AUTH_HINT =
  "Check the site API token in Webflow (Site settings → Apps & integrations → API access). It needs CMS read and write, and Sites read.";

const call = <T>(fetcher: Fetcher, secret: Secret, path: string, init: { method?: string; body?: unknown } = {}) =>
  callJson<T>(fetcher, API + path, {
    name: NAME,
    authHint: AUTH_HINT,
    headers: { Authorization: `Bearer ${secret.token}` },
    ...init,
  });

interface WfSite {
  id: string;
  displayName?: string;
  shortName?: string;
  customDomains?: { url?: string }[];
}
interface WfCollection {
  id: string;
  displayName?: string;
  slug?: string;
  fields?: { slug: string; type: string; isRequired?: boolean; displayName?: string }[];
}
interface WfItem {
  id?: string;
  fieldData?: { slug?: string };
}

const BODY_FIELDS = ["post-body", "body", "content", "post-content", "article-body", "rich-text"];
const SUMMARY_FIELDS = ["post-summary", "summary", "excerpt", "meta-description", "description", "short-description"];
const BLOG_NAME = /blog|post|article|news|journal|insight|stor(y|ies)/i;

/** Which fields the article's body and summary go into. Throws when the collection can't take an article. */
export function mapFields(c: WfCollection): { body: string; summary?: string } {
  const fields = c.fields ?? [];
  const rich = fields.filter((f) => f.type === "RichText");
  const body = BODY_FIELDS.map((s) => rich.find((f) => f.slug === s)).find(Boolean) ?? (rich.length === 1 ? rich[0] : undefined);
  if (!body)
    throw new SiteError(
      rich.length
        ? `The ${c.displayName ?? "chosen"} collection has more than one rich text field. Name one of them “Post Body” in Webflow.`
        : `The ${c.displayName ?? "chosen"} collection has no rich text field for the article.`,
    );
  const text = fields.filter((f) => f.type === "PlainText");
  const summary = SUMMARY_FIELDS.map((s) => text.find((f) => f.slug === s)).find(Boolean);
  const filled = new Set(["name", "slug", body.slug, summary?.slug]);
  const missing = fields.filter((f) => f.isRequired && !filled.has(f.slug));
  if (missing.length)
    throw new SiteError(
      `The ${c.displayName ?? "chosen"} collection has required fields Seofonic can’t fill: ${missing.map((f) => f.displayName ?? f.slug).join(", ")}. Make them optional in Webflow, then connect again.`,
    );
  return { body: body.slug, ...(summary ? { summary: summary.slug } : {}) };
}

function pickSite(sites: WfSite[], websiteDomain: string): WfSite {
  const domains = (s: WfSite) => [...(s.customDomains ?? []).map((d) => d.url ?? ""), s.shortName ? `${s.shortName}.webflow.io` : ""];
  const match = sites.find((s) => domains(s).some((d) => d && sameSite(`https://${d.replace(/^https?:\/\//, "")}`, websiteDomain)));
  if (match) return match;
  if (sites.length === 1) return sites[0];
  if (!sites.length) throw new SiteError("This Webflow token can’t see any site. Make the token in the site’s own settings.");
  throw new SiteError(`This token can see several Webflow sites and none is ${websiteDomain}. Use a token made in that site’s settings.`);
}

function publicBase(site: WfSite, websiteDomain: string): string {
  const custom = (site.customDomains ?? []).map((d) => (d.url ?? "").replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean);
  const own = custom.find((d) => sameSite(`https://${d}`, websiteDomain)) ?? custom[0];
  return `https://${own ?? `${site.shortName}.webflow.io`}`;
}

const fieldData = (settings: Settings, a: SiteArticle) => ({
  name: a.title,
  slug: a.slug,
  [settings.fields!.body]: a.html,
  ...(settings.fields!.summary ? { [settings.fields!.summary]: a.metaDescription } : {}),
});

const liveUrl = (settings: Settings, slug: string | undefined) =>
  slug && settings.publicBase && settings.collectionSlug ? `${settings.publicBase}/${settings.collectionSlug}/${slug}` : null;

export const webflow: SiteConnector = {
  kind: "webflow",
  name: NAME,

  async connect(input, { fetcher, websiteDomain }) {
    const token = (input.token ?? "").trim();
    if (!token) throw new SiteError("Add the Webflow site API token.");
    const secret = { token };
    const { sites = [] } = (await call<{ sites?: WfSite[] }>(fetcher, secret, "/sites")) ?? {};
    const site = pickSite(sites, websiteDomain);
    const { collections = [] } =
      (await call<{ collections?: WfCollection[] }>(fetcher, secret, `/sites/${encodeURIComponent(site.id)}/collections`)) ?? {};
    const asked = (input.collection ?? "").trim().toLowerCase();
    const names = collections.map((c) => c.displayName ?? c.slug ?? c.id).join(", ");
    let chosen: WfCollection | undefined;
    if (asked) {
      chosen = collections.find((c) => [c.id, c.slug, c.displayName].some((v) => v?.toLowerCase() === asked));
      if (!chosen) throw new SiteError(`This site has no collection called “${input.collection!.trim()}”. It has: ${names || "none"}.`);
    } else {
      const blogLike = collections.filter((c) => BLOG_NAME.test(`${c.displayName} ${c.slug}`));
      chosen = blogLike.length === 1 ? blogLike[0] : collections.length === 1 ? collections[0] : undefined;
      if (!chosen)
        throw new SiteError(
          collections.length
            ? `Type which collection articles go into. This site has: ${names}.`
            : "This Webflow site has no CMS collection yet. Add a blog collection in Webflow first.",
        );
    }
    const full = await call<WfCollection>(fetcher, secret, `/collections/${encodeURIComponent(chosen.id)}`);
    const fields = mapFields(full);
    return {
      settings: {
        label: `Webflow site ${site.displayName ?? site.shortName ?? site.id}, collection ${full.displayName ?? chosen.displayName ?? full.slug}`,
        siteId: site.id,
        collectionId: full.id ?? chosen.id,
        collectionSlug: full.slug ?? chosen.slug,
        fields,
        publicBase: publicBase(site, websiteDomain),
      },
      secret,
    };
  },

  async publish(settings, secret, article, fetcher, existingId) {
    const cid = encodeURIComponent(settings.collectionId!);
    const data = fieldData(settings, article);
    if (existingId) {
      try {
        const res = await call<{ items?: WfItem[] }>(fetcher, secret, `/collections/${cid}/items`, {
          method: "PATCH",
          body: { items: [{ id: existingId, isDraft: false, isArchived: false, fieldData: data }] },
        });
        const published = await call<{ publishedItemIds?: string[]; errors?: unknown[] }>(fetcher, secret, `/collections/${cid}/items/publish`, {
          body: { itemIds: [existingId] },
        });
        if (published?.publishedItemIds && !published.publishedItemIds.includes(existingId))
          throw new SiteError("Webflow updated the item but didn’t publish it. Publish the site in Webflow, then try again.");
        return { externalId: existingId, url: liveUrl(settings, res?.items?.[0]?.fieldData?.slug ?? article.slug) };
      } catch (e) {
        // The earlier item was deleted in Webflow: publish a new one.
        if (!(e instanceof SiteError) || e.status !== 404) throw e;
      }
    }
    const item = await call<WfItem>(fetcher, secret, `/collections/${cid}/items/live`, {
      body: { isDraft: false, isArchived: false, fieldData: data },
    });
    if (!item?.id) throw new SiteError("Webflow didn’t send back the new item’s id.");
    return { externalId: item.id, url: liveUrl(settings, item.fieldData?.slug ?? article.slug) };
  },

  async unpublish(settings, secret, externalId, fetcher) {
    // Takes the item off the live site; it stays in the collection as a draft.
    await call(fetcher, secret, `/collections/${encodeURIComponent(settings.collectionId!)}/items/live`, {
      method: "DELETE",
      body: { items: [{ id: externalId }] },
    });
  },

  async test(settings, secret, fetcher) {
    const c = await call<WfCollection>(fetcher, secret, `/collections/${encodeURIComponent(settings.collectionId!)}`);
    mapFields(c);
    return `Webflow accepted the token, and the ${c.displayName ?? "blog"} collection can take articles.`;
  },
};
