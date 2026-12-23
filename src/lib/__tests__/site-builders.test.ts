/**
 * Ready-made connections to site builders (FR-012): WordPress, Webflow,
 * Shopify and Ghost. Every call goes through a fake fetch, so these check
 * what Seofonic sends and how it reads the answers, never a live site.
 */
import { createHmac, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auditPage } from "@/lib/engine/__fixtures__/bakery";
import type { WorkspaceState } from "@/lib/types";
import { decide } from "@/lib/agent/modes";
import { sendsToSite } from "@/lib/content/destination";
import { publicState, publishToSite, siteArticle, testDestination, unpublishFromSite } from "@/lib/content/publish";
import { applyContentAction, scheduledOrReady, type Ctx } from "@/lib/content/workflow";
import { ghost, ghostToken } from "@/lib/content/sites/ghost";
import { baseAddress, bodyWithoutTitle, callJson, SiteError } from "@/lib/content/sites/http";
import { shopify, shopName } from "@/lib/content/sites/shopify";
import { KEY_MISSING, openCredential, sealCredential } from "@/lib/content/sites/vault";
import { mapFields, webflow } from "@/lib/content/sites/webflow";
import { wordpress, wpUrl } from "@/lib/content/sites/wordpress";

const SITE = "https://sweetcrumb.example";
// An address the SSRF check accepts without a DNS lookup.
const WP = "https://93.184.216.34";
const NOW = new Date("2026-12-23T10:00:00Z");
const KEY = randomBytes(32);

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

/** A fake fetch that answers from a list of handlers, in order, and records each call. */
function fake(...answers: ((c: Call) => Response | Promise<Response>)[]) {
  const calls: Call[] = [];
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    const call: Call = {
      url: String(url),
      method: init.method ?? "GET",
      headers: (init.headers ?? {}) as Record<string, string>,
      body: init.body === undefined ? undefined : String(init.body),
    };
    calls.push(call);
    const next = answers.shift();
    if (!next) throw new Error(`Unexpected call to ${url}`);
    return next(call);
  }) as unknown as typeof fetch;
  return { fetcher, calls };
}
const json = (body: unknown, status = 200) => () => new Response(JSON.stringify(body), { status });
const empty = (status = 204) => () => new Response(null, { status });
const article = {
  title: "Eggless birthday cakes in Pune",
  seoTitle: "Eggless birthday cake in Pune: how to order",
  metaDescription: "How to order an eggless birthday cake in Pune.",
  slug: "eggless-birthday-cake-pune",
  html: "<p>Body</p>",
};

describe("sign-in details", () => {
  it("are sealed to one workspace and one builder", () => {
    const sealed = sealCredential({ token: "t0ken" }, "ws1", "webflow", KEY);
    expect(sealed).not.toContain("t0ken");
    expect(openCredential(sealed, "ws1", "webflow", KEY)).toEqual({ token: "t0ken" });
    expect(() => openCredential(sealed, "ws2", "webflow", KEY)).toThrow(/Connect the site again/);
    expect(() => openCredential(sealed, "ws1", "ghost", KEY)).toThrow(/Connect the site again/);
  });

  it("can't be saved or read without the server key", () => {
    expect(() => sealCredential({ token: "x" }, "ws1", "webflow", null)).toThrow(KEY_MISSING);
  });
});

describe("calling a builder", () => {
  it("cleans typed addresses and refuses plain http", () => {
    expect(baseAddress("Example.com/blog/", { keepPath: true })).toBe("https://example.com/blog");
    expect(baseAddress("https://example.com/wp-admin")).toBe("https://example.com");
    expect(() => baseAddress("http://example.com")).toThrow(/https/);
  });

  it("drops a repeated title from the body", () => {
    expect(bodyWithoutTitle("# Title\n\nFirst line")).toBe("First line");
    expect(bodyWithoutTitle("First line\n\n## Part")).toBe("First line\n\n## Part");
  });

  it("refuses private addresses and redirects, and says when sign-in is refused", async () => {
    const opts = { name: "WordPress", authHint: "Check it.", userAddress: true };
    await expect(callJson(fake(json({})).fetcher, "https://127.0.0.1/wp-json", opts)).rejects.toThrow(/SSRF|restricted|Private/);
    await expect(
      callJson(fake(() => new Response(null, { status: 301, headers: { location: "https://www.example.com/" } })).fetcher, `${WP}/x`, opts),
    ).rejects.toThrow(/redirect \(301\) to https:\/\/www.example.com/);
    await expect(callJson(fake(json({ message: "nope" }, 401)).fetcher, `${WP}/x`, opts)).rejects.toThrow(/refused the sign-in details \(401\)\. Check it\./);
    await expect(callJson(fake(json({ message: "Slug taken" }, 400)).fetcher, `${WP}/x`, opts)).rejects.toThrow(/error \(400\): Slug taken/);
  });
});

describe("WordPress", () => {
  it("connects with an application password and checks the user can publish", async () => {
    const { fetcher, calls } = fake(json({ slug: "asha", capabilities: { publish_posts: true } }));
    const { settings, secret } = await wordpress.connect(
      { siteUrl: `${WP}/`, username: "asha", appPassword: "abcd efgh ijkl" },
      { websiteDomain: "sweetcrumb.example", fetcher },
    );
    expect(calls[0].url).toBe(`${WP}/wp-json/wp/v2/users/me?context=edit`);
    expect(calls[0].headers.Authorization).toBe("Basic " + Buffer.from("asha:abcd efgh ijkl").toString("base64"));
    expect(settings.apiBase).toBe(`${WP}/wp-json/wp/v2`);
    expect(settings.label).toBe("WordPress at 93.184.216.34, as asha");
    expect(secret).toEqual({ username: "asha", appPassword: "abcd efgh ijkl" });
  });

  it("falls back to ?rest_route= and refuses users who can't publish", async () => {
    const plain = fake(json({ code: "rest_no_route" }, 404), json({ slug: "asha", capabilities: { publish_posts: true } }));
    const { settings } = await wordpress.connect({ siteUrl: WP, username: "asha", appPassword: "x" }, { websiteDomain: "x", fetcher: plain.fetcher });
    expect(settings.apiBase).toBe(`${WP}/?rest_route=/wp/v2`);
    expect(plain.calls[1].url).toBe(`${WP}/?rest_route=/wp/v2/users/me&context=edit`);
    expect(wpUrl(settings.apiBase!, "/posts/7")).toBe(`${WP}/?rest_route=/wp/v2/posts/7`);
    const reader = fake(json({ slug: "sam", capabilities: { publish_posts: false } }));
    await expect(wordpress.connect({ siteUrl: WP, username: "sam", appPassword: "x" }, { websiteDomain: "x", fetcher: reader.fetcher })).rejects.toThrow(
      /can’t publish posts/,
    );
  });

  it("publishes a post, updates the same one later, and takes it down as a draft", async () => {
    const settings = { label: "", apiBase: `${WP}/wp-json/wp/v2` };
    const secret = { username: "asha", appPassword: "x" };
    const { fetcher, calls } = fake(json({ id: 7, link: `${SITE}/eggless/` }, 201), json({ id: 7, link: `${SITE}/eggless/` }), json({ id: 7 }));
    expect(await wordpress.publish(settings, secret, article, fetcher)).toEqual({ externalId: "7", url: `${SITE}/eggless/` });
    expect(calls[0].url).toBe(`${WP}/wp-json/wp/v2/posts`);
    expect(JSON.parse(calls[0].body!)).toEqual({
      title: article.title,
      content: "<p>Body</p>",
      excerpt: article.metaDescription,
      slug: article.slug,
      status: "publish",
    });
    await wordpress.publish(settings, secret, article, fetcher, "7");
    expect(calls[1].url).toBe(`${WP}/wp-json/wp/v2/posts/7`);
    await wordpress.unpublish(settings, secret, "7", fetcher);
    expect(JSON.parse(calls[2].body!)).toEqual({ status: "draft" });
  });

  it("makes a new post when the earlier one was deleted", async () => {
    const { fetcher, calls } = fake(json({ code: "rest_post_invalid_id" }, 404), json({ id: 9, link: `${SITE}/e/` }, 201));
    const r = await wordpress.publish({ label: "", apiBase: `${WP}/wp-json/wp/v2` }, { username: "a", appPassword: "x" }, article, fetcher, "7");
    expect(r.externalId).toBe("9");
    expect(calls[1].url).toBe(`${WP}/wp-json/wp/v2/posts`);
  });
});

describe("Ghost", () => {
  const key = "64f0aa:" + "ab".repeat(32);

  it("signs a five-minute admin token with the key's secret", () => {
    const token = ghostToken(key, Date.parse("2026-12-23T10:00:00Z"));
    const [head, body, sig] = token.split(".");
    expect(JSON.parse(Buffer.from(head, "base64url").toString())).toEqual({ alg: "HS256", typ: "JWT", kid: "64f0aa" });
    const claims = JSON.parse(Buffer.from(body, "base64url").toString());
    expect(claims.aud).toBe("/admin/");
    expect(claims.exp - claims.iat).toBe(300);
    expect(sig).toBe(createHmac("sha256", Buffer.from("ab".repeat(32), "hex")).update(`${head}.${body}`).digest("base64url"));
    expect(() => ghostToken("not-a-key")).toThrow(/two parts/);
  });

  it("connects from the admin address and publishes HTML", async () => {
    const { fetcher, calls } = fake(json({ posts: [] }), json({ posts: [{ id: "p1", url: `${SITE}/eggless/` }] }, 201));
    const { settings } = await ghost.connect({ adminUrl: `${WP}/ghost/`, adminKey: key }, { websiteDomain: "x", fetcher });
    expect(settings.apiBase).toBe(WP);
    expect(calls[0].headers.Authorization).toMatch(/^Ghost [\w-]+\.[\w-]+\.[\w-]+$/);
    const r = await ghost.publish(settings, { adminKey: key }, article, fetcher);
    expect(r).toEqual({ externalId: "p1", url: `${SITE}/eggless/` });
    expect(calls[1].url).toBe(`${WP}/ghost/api/admin/posts/?source=html`);
    expect(JSON.parse(calls[1].body!).posts[0]).toMatchObject({ title: article.title, html: "<p>Body</p>", status: "published", meta_title: article.seoTitle });
  });

  it("takes a post down by turning it back into a draft, with Ghost's edit check", async () => {
    const { fetcher, calls } = fake(json({ posts: [{ id: "p1", updated_at: "2026-12-22T09:00:00.000Z" }] }), json({ posts: [{ id: "p1" }] }));
    await ghost.unpublish({ label: "", apiBase: WP }, { adminKey: key }, "p1", fetcher);
    expect(calls[1].method).toBe("PUT");
    expect(JSON.parse(calls[1].body!)).toEqual({ posts: [{ status: "draft", updated_at: "2026-12-22T09:00:00.000Z" }] });
  });
});

describe("Webflow", () => {
  const sites = { sites: [{ id: "s1", displayName: "Sweet Crumb", shortName: "sweetcrumb", customDomains: [{ url: "www.sweetcrumb.example" }] }] };
  const collections = { collections: [{ id: "c1", displayName: "Blog Posts", slug: "post" }, { id: "c2", displayName: "Authors", slug: "author" }] };
  const blog = {
    id: "c1",
    displayName: "Blog Posts",
    slug: "post",
    fields: [
      { slug: "name", type: "PlainText", isRequired: true },
      { slug: "slug", type: "PlainText", isRequired: true },
      { slug: "post-body", type: "RichText" },
      { slug: "post-summary", type: "PlainText" },
      { slug: "thumbnail", type: "Image" },
    ],
  };

  it("finds the site and blog collection, and maps the fields", async () => {
    const { fetcher, calls } = fake(json(sites), json(collections), json(blog));
    const { settings, secret } = await webflow.connect({ token: "wf" }, { websiteDomain: "sweetcrumb.example", fetcher });
    expect(calls.map((c) => c.url)).toEqual([
      "https://api.webflow.com/v2/sites",
      "https://api.webflow.com/v2/sites/s1/collections",
      "https://api.webflow.com/v2/collections/c1",
    ]);
    expect(calls[0].headers.Authorization).toBe("Bearer wf");
    expect(settings).toMatchObject({
      siteId: "s1",
      collectionId: "c1",
      collectionSlug: "post",
      fields: { body: "post-body", summary: "post-summary" },
      publicBase: "https://www.sweetcrumb.example",
    });
    expect(secret).toEqual({ token: "wf" });
  });

  it("asks which collection when it can't tell, and refuses ones it can't fill", async () => {
    const two = fake(json(sites), json({ collections: [{ id: "a", displayName: "Recipes" }, { id: "b", displayName: "Team" }] }));
    await expect(webflow.connect({ token: "wf" }, { websiteDomain: "sweetcrumb.example", fetcher: two.fetcher })).rejects.toThrow(
      /Type which collection.*Recipes, Team/,
    );
    expect(() => mapFields({ ...blog, fields: [...blog.fields, { slug: "author", type: "Reference", isRequired: true, displayName: "Author" }] })).toThrow(
      /required fields Seofonic can’t fill: Author/,
    );
    expect(() => mapFields({ id: "x", fields: [{ slug: "name", type: "PlainText" }] })).toThrow(/no rich text field/);
  });

  it("publishes a live item, republishes the same one, and unpublishes it to a draft", async () => {
    const settings = { label: "", collectionId: "c1", collectionSlug: "post", fields: { body: "post-body", summary: "post-summary" }, publicBase: "https://www.sweetcrumb.example" };
    const { fetcher, calls } = fake(
      json({ id: "i1", fieldData: { slug: "eggless-birthday-cake-pune" } }, 202),
      json({ items: [{ id: "i1", fieldData: { slug: "eggless-birthday-cake-pune" } }] }),
      json({ publishedItemIds: ["i1"] }, 202),
      empty(),
    );
    const r = await webflow.publish(settings, { token: "wf" }, article, fetcher);
    expect(r).toEqual({ externalId: "i1", url: "https://www.sweetcrumb.example/post/eggless-birthday-cake-pune" });
    expect(calls[0].url).toBe("https://api.webflow.com/v2/collections/c1/items/live");
    expect(JSON.parse(calls[0].body!)).toEqual({
      isDraft: false,
      isArchived: false,
      fieldData: { name: article.title, slug: article.slug, "post-body": "<p>Body</p>", "post-summary": article.metaDescription },
    });
    await webflow.publish(settings, { token: "wf" }, article, fetcher, "i1");
    expect([calls[1].method, calls[1].url]).toEqual(["PATCH", "https://api.webflow.com/v2/collections/c1/items"]);
    expect(JSON.parse(calls[2].body!)).toEqual({ itemIds: ["i1"] });
    await webflow.unpublish(settings, { token: "wf" }, "i1", fetcher);
    expect([calls[3].method, calls[3].url, calls[3].body]).toEqual([
      "DELETE",
      "https://api.webflow.com/v2/collections/c1/items/live",
      JSON.stringify({ items: [{ id: "i1" }] }),
    ]);
  });
});

describe("Shopify", () => {
  it("reads the store's name from any of its addresses", () => {
    expect(shopName("sweet-crumb")).toBe("sweet-crumb");
    expect(shopName("https://Sweet-Crumb.myshopify.com/admin")).toBe("sweet-crumb");
    expect(shopName("admin.shopify.com/store/sweet-crumb/settings")).toBe("sweet-crumb");
    expect(() => shopName("www.sweetcrumb.example")).toThrow(/myshopify.com/);
  });

  const shopData = {
    data: {
      shop: { name: "Sweet Crumb", primaryDomain: { url: "https://www.sweetcrumb.example" } },
      blogs: { nodes: [{ id: "gid://shopify/Blog/1", title: "News", handle: "news" }] },
      currentAppInstallation: { accessScopes: [{ handle: "write_content" }] },
    },
  };

  it("connects with a Dev Dashboard app's client ID and secret", async () => {
    const { fetcher, calls } = fake(json({ access_token: "tok", expires_in: 86399 }), json(shopData));
    const { settings, secret } = await shopify.connect(
      { store: "sweet-crumb.myshopify.com", clientId: "cid", clientSecret: "csecret" },
      { websiteDomain: "sweetcrumb.example", fetcher },
    );
    expect(calls[0].url).toBe("https://sweet-crumb.myshopify.com/admin/oauth/access_token");
    expect(new URLSearchParams(calls[0].body).get("grant_type")).toBe("client_credentials");
    expect(calls[1].url).toBe("https://sweet-crumb.myshopify.com/admin/api/2026-10/graphql.json");
    expect(calls[1].headers["X-Shopify-Access-Token"]).toBe("tok");
    expect(settings).toMatchObject({ shop: "sweet-crumb", blogId: "gid://shopify/Blog/1", blogHandle: "news", publicBase: "https://www.sweetcrumb.example" });
    expect(secret).toEqual({ clientId: "cid", clientSecret: "csecret" });
  });

  it("refuses an app that can't write posts, and asks which blog when there are several", async () => {
    const noScope = fake(json({ data: { ...shopData.data, currentAppInstallation: { accessScopes: [{ handle: "read_content" }] } } }));
    await expect(shopify.connect({ store: "s", accessToken: "shpat_x" }, { websiteDomain: "x", fetcher: noScope.fetcher })).rejects.toThrow(/write_content/);
    const blogs = { nodes: [{ id: "1", title: "News", handle: "news" }, { id: "2", title: "Recipes", handle: "recipes" }] };
    const two = fake(json({ data: { ...shopData.data, blogs } }));
    await expect(shopify.connect({ store: "s", accessToken: "shpat_x" }, { websiteDomain: "x", fetcher: two.fetcher })).rejects.toThrow(/News, Recipes/);
  });

  it("publishes an article into the blog and hides it to take it down", async () => {
    const settings = { label: "", shop: "sweet-crumb", blogId: "gid://shopify/Blog/1", blogHandle: "news", authorName: "Sweet Crumb", publicBase: "https://www.sweetcrumb.example" };
    const created = { article: { id: "gid://shopify/Article/5", handle: "eggless-birthday-cake-pune", blog: { handle: "news" } }, userErrors: [] };
    const { fetcher, calls } = fake(json({ data: { articleCreate: created } }), json({ data: { articleUpdate: created } }));
    const r = await shopify.publish(settings, { accessToken: "shpat_x" }, article, fetcher);
    expect(r).toEqual({ externalId: "gid://shopify/Article/5", url: "https://www.sweetcrumb.example/blogs/news/eggless-birthday-cake-pune" });
    const sent = JSON.parse(calls[0].body!);
    expect(sent.variables.article).toEqual({
      title: article.title,
      handle: article.slug,
      body: "<p>Body</p>",
      summary: article.metaDescription,
      isPublished: true,
      blogId: "gid://shopify/Blog/1",
      author: { name: "Sweet Crumb" },
    });
    await shopify.unpublish(settings, { accessToken: "shpat_x" }, "gid://shopify/Article/5", fetcher);
    expect(JSON.parse(calls[1].body!).variables).toEqual({ id: "gid://shopify/Article/5", article: { isPublished: false } });
  });

  it("passes on what Shopify says went wrong", async () => {
    const { fetcher } = fake(json({ data: { articleCreate: { article: null, userErrors: [{ message: "Handle has already been taken" }] } } }));
    await expect(shopify.publish({ label: "", shop: "s", blogId: "b" }, { accessToken: "x" }, article, fetcher)).rejects.toThrow(
      /Handle has already been taken/,
    );
  });
});

describe("publishing through a connected builder", () => {
  const BODY = [
    "# Eggless birthday cakes in Pune",
    "Eggless birthday cakes in Pune are easy to order when you know what to ask for.",
    "## Choosing an eggless birthday cake in Pune",
    ...Array.from(
      { length: 40 },
      () => "Pick a flavour your guests enjoy and ask the bakery how the sponge stays soft without eggs, then plan the order around the party time.",
    ),
  ].join("\n\n");
  let n = 0;
  const ctx = (): Ctx => ({ now: NOW, actor: "Asha", newId: () => `b${++n}` });
  const before = process.env.PUBLISHING_ENCRYPTION_KEY;
  beforeAll(() => {
    process.env.PUBLISHING_ENCRYPTION_KEY = KEY.toString("base64");
  });
  afterAll(() => {
    process.env.PUBLISHING_ENCRYPTION_KEY = before;
  });

  function connectedState(extra: Partial<WorkspaceState> = {}) {
    const state = {
      organizationName: "Sweet Crumb Bakery",
      websiteDomain: "sweetcrumb.example",
      marketLocale: "India",
      plan: "starter",
      agentMode: "supervised",
      monthlyArticlesUsed: 0,
      monthlyArticlesLimit: 4,
      businessProfile: [],
      latestAudit: auditPage(`${SITE}/`, "<html><head><title>Sweet Crumb</title></head><body><p>Cakes in Pune.</p></body></html>"),
      keywords: [],
      competitors: [],
      articles: [],
      tasks: [],
      gscMetrics: [],
      recommendations: [],
      integrations: [],
      publishing: {
        kind: "wordpress",
        builder: { label: "WordPress at sweetcrumb.example, as asha", apiBase: `${WP}/wp-json/wp/v2`, connectedAt: NOW.toISOString(), connectedBy: "Asha" },
        credential: sealCredential({ username: "asha", appPassword: "x" }, "ws1", "wordpress"),
      },
      ...extra,
    } as unknown as WorkspaceState;
    applyContentAction(state, { action: "start_article", topic: "eggless birthday cake pune" }, ctx());
    const id = state.articles[0].id;
    applyContentAction(
      state,
      {
        action: "save_article",
        articleId: id,
        title: "Eggless birthday cakes in Pune",
        seoTitle: "Eggless birthday cake in Pune: how to order",
        metaDescription: "How to order an eggless birthday cake in Pune: flavours, sizes, delivery and what to ask the bakery before you pay.",
        slug: "eggless-birthday-cake-pune",
        bodyMarkdown: BODY,
        sources: [`${SITE}/`],
      },
      ctx(),
    );
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    return { state, id };
  }
  const page = (async (url: string) => ({ finalUrl: url, html: "", statusCode: 200, loadTimeMs: 1, robotsHeader: "" })) as never;

  it("counts as sending to the site for the schedule and the agent modes", () => {
    const { state } = connectedState();
    expect(sendsToSite(state.publishing)).toBe(true);
    expect(sendsToSite(publicState(state).publishing)).toBe(true);
    const a = { ...state.articles[0], scheduledDate: "2026-12-30" };
    expect(scheduledOrReady(state, a, NOW)).toBe("scheduled");
    expect(decide({ ...state, agentMode: "autonomous", agentSettings: { autoPublish: true, setBy: "o", setAt: "" } }, "auto_publish").allowed).toBe(true);
    expect(decide({ ...state, agentMode: "advisory" }, "publish_now", { article: state.articles[0] }).allowed).toBe(false);
  });

  it("publishes without the repeated title, confirms the page, and records the builder's id", async () => {
    const { state, id } = connectedState();
    const { fetcher, calls } = fake(json({ id: 7, link: `${SITE}/eggless-birthday-cake-pune/` }, 201));
    const result = await publishToSite(state, id, "Asha", NOW, { fetcher, fetchPage: page, workspaceId: "ws1" });
    expect(result).toEqual({ ok: true, message: `Live at ${SITE}/eggless-birthday-cake-pune/` });
    const sent = JSON.parse(calls[0].body!);
    expect(sent.content).not.toContain("<h1>");
    expect(sent.content).toContain("<h2>Choosing an eggless birthday cake in Pune</h2>");
    expect(state.articles[0].publication).toMatchObject({ method: "wordpress", externalId: "7", url: `${SITE}/eggless-birthday-cake-pune/` });
    expect(siteArticle(state.articles[0]).html).not.toContain("<h1>");
  });

  it("needs this workspace's id to open the sign-in details, and records a failure", async () => {
    const { state, id } = connectedState();
    const r = await publishToSite(state, id, "Asha", NOW, { fetcher: fake().fetcher, workspaceId: "other" });
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/Connect the site again/);
    expect(state.articles[0].publishError?.message).toMatch(/Connect the site again/);
  });

  it("takes a post down only with its own confirmation, and puts it back up as the same post", async () => {
    const { state, id } = connectedState();
    const { fetcher, calls } = fake(
      json({ id: 7, link: `${SITE}/e/` }, 201),
      json({ id: 7 }),
      json({ id: 7, link: `${SITE}/e/` }),
    );
    await publishToSite(state, id, "Asha", NOW, { fetcher, fetchPage: page, workspaceId: "ws1" });
    await expect(unpublishFromSite(state, id, NOW, { fetcher, workspaceId: "ws1" })).rejects.toThrow(/separate confirmation/);
    const down = await unpublishFromSite(state, id, NOW, { fetcher, workspaceId: "ws1", confirmed: true });
    expect(down).toEqual({ ok: true, message: "WordPress took it off your site and kept it as a draft." });
    expect(JSON.parse(calls[1].body!)).toEqual({ status: "draft" });
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    await publishToSite(state, id, "Asha", NOW, { fetcher, fetchPage: page, workspaceId: "ws1" });
    expect(calls[2].url).toBe(`${WP}/wp-json/wp/v2/posts/7`);
  });

  it("never sends the sign-in details to the browser", () => {
    const { state } = connectedState();
    const shown = publicState(state);
    expect(shown.publishing?.credential).toBeUndefined();
    expect(shown.publishing?.builder?.label).toMatch(/WordPress/);
    expect(state.publishing?.credential).toBeTruthy();
  });

  it("checks the connection on request", async () => {
    const { state } = connectedState();
    const ok = await testDestination(state, "ws1", fake(json({ slug: "asha", capabilities: { publish_posts: true } })).fetcher);
    expect(ok).toEqual({ ok: true, message: "WordPress accepted the sign-in for asha." });
    const refused = await testDestination(state, "ws1", fake(json({}, 401)).fetcher);
    expect(refused.ok).toBe(false);
    expect(refused.message).toMatch(/refused the sign-in details/);
  });
});

it("SiteError carries the builder's status", () => {
  expect(new SiteError("x", 404).status).toBe(404);
});
