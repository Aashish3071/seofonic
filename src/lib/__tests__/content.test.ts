/**
 * The content pipeline: the 30-day plan, briefs and drafts, the checks on
 * them, approval, and publishing to any site by webhook or by hand.
 */
import { describe, expect, it } from "vitest";
import { auditPage } from "@/lib/engine/__fixtures__/bakery";
import type { Recommendation } from "@/lib/engine/recommend";
import type { ArticleRecord, KeywordRecord, WorkspaceState } from "@/lib/types";
import { buildPlan, intentOf, slotDates } from "@/lib/content/plan";
import { claimsToCheck, copiedPassages, keepOwnLinks, monthlyUsage, slugify } from "@/lib/content/articles";
import { checkOutline, parseJson, writeBrief, writeDraft, briefFromData, type ContentWriter } from "@/lib/content/ai";
import { markdownToHtml } from "@/lib/content/markdown";
import { exportArticle } from "@/lib/content/exportFile";
import {
  confirmLive,
  publicState,
  publishByWebhook,
  sendWebhook,
  signature,
  unpublishByWebhook,
  webhookPayload,
} from "@/lib/content/publish";
import { applyContentAction, WorkflowError, type Ctx } from "@/lib/content/workflow";

const SITE = "https://sweetcrumb.example";
const NOW = new Date("2026-12-16T10:00:00Z");

const HOME = `<!doctype html><html><head><title>Sweet Crumb Bakery in Pune</title>
<meta name="description" content="Eggless cakes and fresh bread baked daily in Pune."></head>
<body><h1>Eggless cakes in Pune</h1><h2>Eggless cakes</h2><h2>Delivery in Pune</h2>
<p>We bake eggless cakes and sourdough bread every morning in Koregaon Park, Pune. Orders placed before 11 am are delivered the same day across Pune.</p>
<p>Our eggless chocolate cake costs 650 rupees for half a kilo and is our most ordered cake for birthdays in the city.</p>
</body></html>`;

function rec(partial: Partial<Recommendation>): Recommendation {
  return ({
    id: "r1",
    findingId: "f1",
    ruleId: "T3",
    ruleVersion: 1,
    ruleName: "Missing page",
    actionType: "create_page",
    title: "Write a page",
    why: "Searches show your site with no good page.",
    evidence: [],
    draft: null,
    gain: { kind: "none" },
    confidence: "high",
    effort: "large",
    severity: "medium",
    blocker: false,
    owner: "",
    fixBy: "2026-12-30",
    checkAfter: { days: 90, label: "90 days" },
    status: "open",
    stakeShare: 0.1,
    ...partial,
  }) as unknown as Recommendation;
}

function keyword(k: string, extra: Partial<KeywordRecord> = {}): KeywordRecord {
  return {
    id: "k-" + k,
    keyword: k,
    avgMonthlySearches: 880,
    advertiserCompetition: "LOW",
    organicDifficultyEstimate: null,
    tailType: "long-tail",
    intent: "informational",
    branded: false,
    cluster: "",
    mappedUrl: null,
    currentGscPosition: null,
    opportunityScore: 50,
    confidence: "medium",
    source: "google_ads_keyword_planner",
    refreshedAt: "2026-12-15T00:00:00Z",
    ...extra,
  };
}

function baseState(extra: Partial<WorkspaceState> = {}): WorkspaceState {
  const home = auditPage(`${SITE}/`, HOME);
  return {
    organizationName: "Sweet Crumb Bakery",
    websiteDomain: "sweetcrumb.example",
    marketLocale: "India",
    plan: "starter",
    agentMode: "supervised",
    monthlyArticlesUsed: 0,
    monthlyArticlesLimit: 4,
    businessProfile: [],
    latestAudit: home,
    keywords: [],
    competitors: [],
    articles: [],
    tasks: [],
    gscMetrics: [],
    recommendations: [],
    integrations: [],
    ...extra,
  } as unknown as WorkspaceState;
}

let n = 0;
const ctx = (): Ctx => ({ now: NOW, actor: "Asha", newId: () => `id${++n}` });

const BODY = (extra = "") =>
  [
    "Eggless birthday cakes in Pune are easy to order when you know what to ask for. " + extra,
    "## Choosing an eggless birthday cake in Pune",
    ...Array.from(
      { length: 40 },
      () => "Pick a flavour your guests enjoy and ask the bakery how the sponge stays soft without eggs, then plan the order around the party time.",
    ),
    "## Ordering and delivery",
    "Order a day ahead when you can, and check the delivery area before you pay. Ask for the cake to be boxed flat so it travels well.",
  ].join("\n\n");

describe("30-day plan", () => {
  it("plans only from the analysis and the user's keywords, never invented topics", () => {
    const state = baseState({
      analysis: {
        actions: [
          rec({ id: "a1", query: "eggless birthday cake pune" }),
          rec({ id: "a2", actionType: "rewrite_title_description", query: "bakery pune" }),
        ],
        worthALook: [rec({ id: "a3", ruleId: "A4", actionType: "answer_question", query: "how long does sourdough stay fresh" })],
        closed: [],
        findings: [],
      } as unknown as WorkspaceState["analysis"],
      keywords: [
        keyword("custom cake price pune", { opportunityScore: 80, intent: "transactional" }),
        keyword("eggless birthday cakes pune"), // same topic as the first action
        keyword("sweet crumb bakery", { branded: true }),
        keyword("eggless cakes", { opportunityScore: 99 }), // the home page already covers it
      ],
    });
    const plan = buildPlan(state, NOW, () => `p${++n}`);
    expect(plan.items.map((i) => i.topic)).toEqual([
      "eggless birthday cake pune",
      "how long does sourdough stay fresh",
      "custom cake price pune",
    ]);
    expect(plan.items.map((i) => i.source.kind)).toEqual(["action", "action", "keyword"]);
    expect(plan.items[2].source.why).toContain("880 searches a month");
    expect(plan.from).toBe("2026-12-17");
    expect(plan.to).toBe("2027-01-15");
    expect(plan.items.map((i) => i.publishDate)).toEqual(["2026-12-17", "2026-12-24", "2026-12-31"]);
    expect(plan.basis).toHaveLength(3);
  });

  it("is empty and says what would fill it when there's no data", () => {
    const plan = buildPlan(baseState(), NOW, () => "x");
    expect(plan.items).toEqual([]);
    expect(plan.basis[0]).toMatch(/Add keywords/);
  });

  it("keeps started, skipped and user topics when rebuilt", () => {
    const state = baseState({ keywords: [keyword("sourdough starter guide"), keyword("custom cake price pune")] });
    applyContentAction(state, { action: "build_plan" }, ctx());
    const [first, second] = state.contentPlan!.items;
    applyContentAction(state, { action: "update_plan_item", itemId: second.id, status: "skipped" }, ctx());
    applyContentAction(state, { action: "add_plan_item", topic: "wedding cake tasting", publishDate: "2026-12-20" }, ctx());
    applyContentAction(state, { action: "start_article", itemId: first.id }, ctx());
    applyContentAction(state, { action: "build_plan" }, ctx());
    const topics = state.contentPlan!.items.map((i) => `${i.topic}:${i.status}`);
    expect(topics).toContain(`${first.topic}:writing`);
    expect(topics).toContain(`${second.topic}:skipped`);
    expect(topics).toContain("wedding cake tasting:planned");
    expect(state.contentPlan!.items).toHaveLength(3);
  });

  it("spreads dates and reads intent from words", () => {
    expect(slotDates("2026-12-17", 4)).toEqual(["2026-12-17", "2026-12-24", "2026-12-31", "2027-01-07"]);
    expect(intentOf("cake price pune")).toBe("transactional");
    expect(intentOf("best bakery in pune")).toBe("commercial");
    expect(intentOf("how to store sourdough")).toBe("informational");
  });
});

describe("checks on drafts", () => {
  const sources = ["Our eggless chocolate cake costs 650 rupees for half a kilo."];
  it("lists sentences with numbers or outside claims a person must check", () => {
    const body = "## Prices\nA half kilo cake costs 650 rupees. Most cakes cost 900 rupees. Studies show people prefer chocolate. Order early.";
    expect(claimsToCheck(body, sources)).toEqual(["Most cakes cost 900 rupees.", "Studies show people prefer chocolate."]);
  });

  it("finds passages copied from the user's own pages", () => {
    const page = "We bake eggless cakes and sourdough bread every morning in Koregaon Park, Pune, for families across the city.";
    expect(copiedPassages("Intro. We bake eggless cakes and sourdough bread every morning in Koregaon Park, Pune, today.", [page])).toHaveLength(1);
    expect(copiedPassages("We bake cakes in Pune.", [page])).toEqual([]);
  });

  it("keeps links to the user's site and turns others into text", () => {
    const out = keepOwnLinks("[menu](/menu) [cakes](https://www.sweetcrumb.example/cakes) [rival](https://rival.example/)", "sweetcrumb.example");
    expect(out.body).toBe("[menu](/menu) [cakes](https://www.sweetcrumb.example/cakes) rival");
    expect(out.removed).toBe(1);
  });

  it("makes slugs and counts the month's AI drafts", () => {
    expect(slugify("Eggless Cakes: Pune’s Guide!")).toBe("eggless-cakes-pune-s-guide");
    const state = baseState({ monthlyArticlesUsed: 3, articlesMonth: "2026-11" });
    expect(monthlyUsage(state, NOW)).toEqual({ used: 0, limit: 4, month: "2026-12" });
  });
});

describe("briefs and drafts", () => {
  const stub = (answers: string[]): ContentWriter => ({
    async write() {
      const text = answers.shift();
      return text ? { text, provider: "Gemini" } : null;
    },
  });
  const state = baseState();
  const base = briefFromData(state, "eggless birthday cake pune", "informational", undefined, NOW);

  it("builds the data parts without AI", () => {
    expect(base.internalLinks.map((l) => l.url)).toEqual([`${SITE}/`]);
    expect(base.outline).toEqual([]);
    expect(base.aiProvider).toBeNull();
  });

  it("rejects an AI outline that adds numbers, and keeps one that passes", async () => {
    const bad = JSON.stringify({
      title: "Eggless birthday cakes",
      seoTitle: "Eggless birthday cake in Pune: 10 tips",
      metaDescription: "How to order an eggless birthday cake in Pune, with 10 tips from 25 years of baking for parties.",
      outline: ["Why 9 in 10 parents choose eggless", "Flavours", "Delivery"],
    });
    const good = "```json\n" + JSON.stringify({
      title: "Ordering an eggless birthday cake in Pune",
      seoTitle: "Eggless birthday cake in Pune: how to order",
      metaDescription: "How to order an eggless birthday cake in Pune: flavours, sizes, same-day delivery and what to ask the bakery.",
      outline: ["Choosing a flavour", "Sizes for your party", "Ordering and delivery"],
    }) + "\n```";
    const written = await writeBrief(state, base, "eggless birthday cake pune", stub([bad, good]));
    expect(written.brief.outline).toEqual(["Choosing a flavour", "Sizes for your party", "Ordering and delivery"]);
    expect(written.seoTitle).toBe("Eggless birthday cake in Pune: how to order");
    expect(written.brief.aiProvider).toBe("Gemini");
    expect(written.brief.note).toBeUndefined();
  });

  it("leaves parts empty, with the reason, when the AI fails twice", async () => {
    const written = await writeBrief(state, base, "eggless birthday cake pune", stub(["not json", "still not"]));
    expect(written.brief.outline).toEqual([]);
    expect(written.seoTitle).toBe("");
    expect(written.brief.note).toMatch(/didn’t pass the checks/);
    expect(checkOutline(["One", "Two"], []).ok).toBe(false);
    expect(parseJson('x {"a":1} y')).toEqual({ a: 1 });
  });

  it("strips other sites' links and a title from a draft, and reports its checks", async () => {
    const draft = await writeDraft(
      state,
      { title: "Eggless cakes", primaryKeyword: "eggless birthday cake pune", brief: base },
      stub(["```markdown\n# A title\n\nAn eggless birthday cake in Pune, see [this](https://rival.example/x).\n\n## Flavours\nChocolate costs 650 rupees.\n```"]),
    );
    expect(draft!.bodyMarkdown.startsWith("An eggless birthday cake in Pune, see this.")).toBe(true);
    expect(draft!.removedLinks).toBe(1);
    expect(draft!.checks).toContain("The search words are in the opening paragraph");
    expect(draft!.checks).toContain("Every number is on your pages or in your profile");
  });
});

describe("editorial workflow", () => {
  function withArticle() {
    const state = baseState();
    applyContentAction(state, { action: "start_article", topic: "eggless birthday cake pune" }, ctx());
    return { state, id: state.articles[0].id };
  }
  const save = (id: string, body: string): Parameters<typeof applyContentAction>[1] => ({
    action: "save_article",
    articleId: id,
    title: "Eggless birthday cakes in Pune",
    seoTitle: "Eggless birthday cake in Pune: how to order",
    metaDescription: "How to order an eggless birthday cake in Pune: flavours, sizes, delivery and what to ask the bakery before you pay.",
    slug: "eggless-birthday-cake-pune",
    bodyMarkdown: body,
    sources: [`${SITE}/`],
  });

  it("starts with a brief and no draft", () => {
    const { state } = withArticle();
    expect(state.articles[0].state).toBe("researched");
    expect(state.articles[0].sources).toEqual([`${SITE}/`]);
  });

  it("blocks approval until a person checks the flagged sentences", () => {
    const { state, id } = withArticle();
    applyContentAction(state, save(id, BODY("Most cakes cost 900 rupees.")), ctx());
    const a = state.articles[0];
    expect(a.claimsToCheck).toEqual(["Most cakes cost 900 rupees."]);
    expect(a.state).toBe("QA");
    expect(() => applyContentAction(state, { action: "approve", articleId: id }, ctx())).toThrow(WorkflowError);
    applyContentAction(state, { action: "confirm_claims", articleId: id }, ctx());
    expect(state.articles[0].claimsCheckedBy?.by).toBe("Asha");
    expect(state.articles[0].qa.passed).toBe(true);
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    expect(state.articles[0].approval?.by).toBe("Asha");
  });

  it("keeps versions, and any edit clears approval", () => {
    const { state, id } = withArticle();
    applyContentAction(state, save(id, BODY()), ctx());
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    applyContentAction(state, save(id, BODY("Ask about nut-free options too.")), ctx());
    const a = state.articles[0];
    expect(a.approval).toBeUndefined();
    expect(a.versions).toHaveLength(1);
    applyContentAction(state, { action: "restore_version", articleId: id, index: 0 }, ctx());
    expect(state.articles[0].bodyMarkdown).toBe(BODY());
    expect(state.articles[0].versions).toHaveLength(2);
  });

  it("schedules an approved article only when a webhook will send it", () => {
    const { state, id } = withArticle();
    applyContentAction(state, save(id, BODY()), ctx());
    applyContentAction(state, { action: "set_date", articleId: id, date: "2026-12-20" }, ctx());
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    expect(state.articles[0].state).toBe("pending approval");
    state.publishing = { kind: "webhook", webhookUrl: "https://93.184.216.34/hook", secret: "s" };
    applyContentAction(state, { action: "set_date", articleId: id, date: "2026-12-21" }, ctx());
    expect(state.articles[0].state).toBe("scheduled");
  });
});

describe("publishing to any site", () => {
  async function approved() {
    const state = baseState({
      publishing: { kind: "webhook", webhookUrl: "https://93.184.216.34/hook", secret: "whsec_test" },
    });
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
        bodyMarkdown: BODY(),
        sources: [`${SITE}/`],
      },
      ctx(),
    );
    return { state, id };
  }

  it("signs each request so the site can check it came from Seofonic", async () => {
    const { state, id } = await approved();
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    const calls: { headers: Record<string, string>; body: string }[] = [];
    const fetcher = (async (_url: string, init: RequestInit) => {
      calls.push({ headers: init.headers as Record<string, string>, body: init.body as string });
      return new Response(JSON.stringify({ url: `${SITE}/blog/eggless`, id: 42 }), { status: 201 });
    }) as unknown as typeof fetch;
    const fetchPage = (async (url: string) => ({ finalUrl: url, html: "", statusCode: 200, loadTimeMs: 1, robotsHeader: "" })) as never;
    const result = await publishByWebhook(state, id, "Asha", NOW, { fetcher, fetchPage });
    expect(result.ok).toBe(true);
    const [sent] = calls;
    expect(sent.headers["X-Seofonic-Signature"]).toBe(signature("whsec_test", sent.headers["X-Seofonic-Timestamp"], sent.body));
    expect(JSON.parse(sent.body).article.bodyHtml).toContain("<h2>Choosing an eggless birthday cake in Pune</h2>");
    const a = state.articles[0];
    expect(a.state).toBe("published");
    expect(a.publication).toMatchObject({ method: "webhook", url: `${SITE}/blog/eggless`, externalId: "42", by: "Asha" });
    expect(a.wordpressPostId).toBeNull();
  });

  it("never publishes without approval, and records a failed send", async () => {
    const { state, id } = await approved();
    await expect(publishByWebhook(state, id, "Asha", NOW)).rejects.toThrow(/Approve/);
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    const fetcher = (async () => new Response("nope", { status: 500 })) as unknown as typeof fetch;
    const result = await publishByWebhook(state, id, "Asha", NOW, { fetcher });
    expect(result).toEqual({ ok: false, message: "Your site answered with an error (500)." });
    expect(state.articles[0].state).not.toBe("published");
    expect(state.articles[0].publishError?.message).toMatch(/500/);
  });

  it("doesn't show an address that isn't on the user's site", async () => {
    const { state, id } = await approved();
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    const fetcher = (async () => new Response(JSON.stringify({ url: "https://elsewhere.example/p" }), { status: 200 })) as unknown as typeof fetch;
    await publishByWebhook(state, id, "Asha", NOW, { fetcher });
    expect(state.articles[0].publication?.url).toBeNull();
    expect(state.articles[0].publication?.note).toMatch(/isn’t on sweetcrumb.example/);
    const accepts = (async () => new Response(null, { status: 204 })) as unknown as typeof fetch;
    // Taking a post down needs its own confirmation.
    await expect(unpublishByWebhook(state, id, NOW, { fetcher: accepts })).rejects.toThrow(/separate confirmation/);
    const down = await unpublishByWebhook(state, id, NOW, { fetcher: accepts, confirmed: true });
    expect(down.ok).toBe(true);
    expect(state.articles[0].state).not.toBe("published");
    expect(state.articles[0].approval).toBeUndefined();
  });

  it("refuses private addresses, plain http and redirects", async () => {
    const payload = webhookPayload(baseState(), null, "test", "t1", NOW.toISOString());
    const ok = (async () => new Response(null, { status: 302, headers: { location: "https://x.example" } })) as unknown as typeof fetch;
    expect((await sendWebhook({ kind: "webhook", webhookUrl: "https://127.0.0.1/hook", secret: "s" }, payload, ok)).ok).toBe(false);
    expect((await sendWebhook({ kind: "webhook", webhookUrl: "http://93.184.216.34/hook", secret: "s" }, payload, ok)).message).toMatch(/https/);
    expect((await sendWebhook({ kind: "webhook", webhookUrl: "https://93.184.216.34/hook", secret: "s" }, payload, ok)).message).toMatch(/redirect/);
  });

  it("confirms a page posted by hand only when it opens on the user's site", async () => {
    const state = baseState();
    const page = (status: number) => (async (url: string) => ({ finalUrl: url, html: "", statusCode: status, loadTimeMs: 1, robotsHeader: "" })) as never;
    expect(await confirmLive(state, `${SITE}/blog/x`, page(200))).toEqual({ ok: true, url: `${SITE}/blog/x` });
    expect((await confirmLive(state, `${SITE}/blog/x`, page(404))).ok).toBe(false);
    expect((await confirmLive(state, "https://other.example/x", page(200))).ok).toBe(false);
  });

  it("never sends the signing key to the browser", () => {
    const state = baseState({ publishing: { kind: "webhook", webhookUrl: "https://93.184.216.34/h", secret: "whsec_x" } });
    expect(publicState(state).publishing?.secret).toBeUndefined();
    expect(state.publishing?.secret).toBe("whsec_x");
  });
});

describe("article files", () => {
  it("escapes HTML and unsafe links", () => {
    const html = markdownToHtml('## Hi <b>\n\nA [link](javascript:alert) and **bold** <script>x</script>\n\n- one\n- two');
    expect(html).toBe(
      "<h2>Hi &lt;b&gt;</h2>\n<p>A link and <strong>bold</strong> &lt;script&gt;x&lt;/script&gt;</p>\n<ul><li>one</li><li>two</li></ul>",
    );
  });

  it("exports Markdown with front matter and a standalone HTML page", () => {
    const a = {
      title: "Cakes",
      seoTitle: "Cakes in Pune",
      metaDescription: 'Say "hi"',
      slug: "cakes",
      scheduledDate: "2026-12-20",
      bodyMarkdown: "Hello",
    } as unknown as ArticleRecord;
    expect(exportArticle(a, "md").body).toContain('description: "Say \\"hi\\""');
    expect(exportArticle(a, "html").body).toContain('<meta name="description" content="Say &quot;hi&quot;">');
  });
});
