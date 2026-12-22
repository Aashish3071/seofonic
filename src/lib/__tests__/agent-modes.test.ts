/**
 * PRD FR-017: the agent mode decides what Seofonic may do on its own, and the
 * server enforces it where each action happens.
 */
import { describe, expect, it } from "vitest";
import { auditPage } from "@/lib/engine/__fixtures__/bakery";
import type { AgentMode, WorkspaceState } from "@/lib/types";
import { publishByWebhook, unpublishByWebhook } from "@/lib/content/publish";
import {
  applyContentAction,
  applyModeToArticles,
  autoApprove,
  autoPublishable,
  WorkflowError,
  type Ctx,
} from "@/lib/content/workflow";
import { agentSettingsFor, decide, modeBrief, modeOf } from "@/lib/agent/modes";
import { highRiskOf } from "@/lib/engine/recommend";
import { tidyState } from "@/lib/store/tidy";

const SITE = "https://sweetcrumb.example";
const NOW = new Date("2026-12-16T10:00:00Z");
const TODAY = "2026-12-16";
const HOOK = { kind: "webhook" as const, webhookUrl: "https://93.184.216.34/hook", secret: "whsec_test" };

const HOME = `<!doctype html><html><head><title>Sweet Crumb Bakery in Pune</title>
<meta name="description" content="Eggless cakes and fresh bread baked daily in Pune."></head>
<body><h1>Eggless cakes in Pune</h1><h2>Eggless cakes</h2><h2>Delivery in Pune</h2>
<p>We bake eggless cakes and sourdough bread every morning in Koregaon Park, Pune. Orders placed before 11 am are delivered the same day across Pune.</p>
</body></html>`;

const BODY = [
  "Eggless birthday cakes in Pune are easy to order when you know what to ask for.",
  "## Choosing an eggless birthday cake in Pune",
  ...Array.from(
    { length: 40 },
    () => "Pick a flavour your guests enjoy and ask the bakery how the sponge stays soft without eggs, then plan the order around the party time.",
  ),
  "## Ordering and delivery",
  "Order a day ahead when you can, and check the delivery area before you pay. Ask for the cake to be boxed flat so it travels well.",
].join("\n\n");

function baseState(mode: AgentMode, extra: Partial<WorkspaceState> = {}): WorkspaceState {
  return {
    organizationName: "Sweet Crumb Bakery",
    websiteDomain: "sweetcrumb.example",
    marketLocale: "India",
    plan: "starter",
    agentMode: mode,
    monthlyArticlesUsed: 0,
    monthlyArticlesLimit: 4,
    businessProfile: [],
    latestAudit: auditPage(`${SITE}/`, HOME),
    keywords: [],
    competitors: [],
    articles: [],
    tasks: [],
    gscMetrics: [],
    recommendations: [],
    integrations: [],
    publishing: HOOK,
    ...extra,
  } as unknown as WorkspaceState;
}

let n = 0;
const ctx = (): Ctx => ({ now: NOW, actor: "Asha", newId: () => `id${++n}` });

/** A written article that passes its checks, dated `date`. */
function ready(state: WorkspaceState, date: string | null = TODAY) {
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
  applyContentAction(state, { action: "set_date", articleId: id, date }, ctx());
  expect(state.articles[0].qa.passed).toBe(true);
  return id;
}

const ok = (async () => new Response(JSON.stringify({ id: 7 }), { status: 201 })) as unknown as typeof fetch;

describe("advisory mode", () => {
  it("sends nothing to the website, by a person or on a date", async () => {
    const state = baseState("advisory");
    const id = ready(state, "2026-12-20");
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    // Approved, but not queued: nothing goes out on its date.
    expect(state.articles[0].state).toBe("pending approval");
    await expect(publishByWebhook(state, id, "Asha", NOW, { fetcher: ok })).rejects.toThrow(/advisory mode/);
    await expect(publishByWebhook(state, id, "cron", NOW, { fetcher: ok, via: "schedule" })).rejects.toThrow(/advisory mode/);
    expect(state.articles[0].state).not.toBe("published");
  });

  it("stops a scheduled article when the owner switches to advisory", () => {
    const state = baseState("supervised");
    const id = ready(state, "2026-12-20");
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    expect(state.articles[0].state).toBe("scheduled");
    state.agentMode = "advisory";
    applyModeToArticles(state, NOW);
    expect(state.articles[0].state).toBe("pending approval");
    expect(state.articles[0].approval).toBeDefined();
    // Back to supervised: it is queued again.
    state.agentMode = "supervised";
    applyModeToArticles(state, NOW);
    expect(state.articles[0].state).toBe("scheduled");
  });

  it("won't ask the site to take a post down", () => {
    const state = baseState("advisory");
    expect(decide(state, "unpublish", { confirmed: true })).toMatchObject({ allowed: false });
  });
});

describe("supervised mode", () => {
  it("publishes only what a person approved", async () => {
    const state = baseState("supervised");
    const id = ready(state);
    await expect(publishByWebhook(state, id, "Asha", NOW, { fetcher: ok })).rejects.toThrow(/Approve/);
    expect(autoPublishable(state, TODAY)).toEqual([]);
    expect(() => autoApprove(state, id, NOW, TODAY)).toThrow(WorkflowError);
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    const result = await publishByWebhook(state, id, "Asha", NOW, { fetcher: ok });
    expect(result.ok).toBe(true);
    expect(state.articles[0].state).toBe("published");
  });

  it("needs a separate confirmation to take a post down", async () => {
    const state = baseState("supervised");
    const id = ready(state);
    applyContentAction(state, { action: "approve", articleId: id }, ctx());
    await publishByWebhook(state, id, "Asha", NOW, { fetcher: ok });
    await expect(unpublishByWebhook(state, id, NOW, { fetcher: ok })).rejects.toThrow(/separate confirmation/);
    expect(state.articles[0].state).toBe("published");
    expect((await unpublishByWebhook(state, id, NOW, { fetcher: ok, confirmed: true })).ok).toBe(true);
  });
});

describe("autonomous mode", () => {
  const autonomous = (autoPublish: boolean, extra: Partial<WorkspaceState> = {}) =>
    baseState("autonomous", { agentSettings: agentSettingsFor("autonomous", { autoPublish }, "Asha", NOW), ...extra });

  it("publishes a passing article on its date only when the owner pre-authorized it", async () => {
    expect(autoPublishable(autonomous(false), TODAY)).toEqual([]);
    const state = autonomous(true);
    const id = ready(state);
    expect(autoPublishable(state, TODAY).map((a) => a.id)).toEqual([id]);
    const a = autoApprove(state, id, NOW, TODAY);
    expect(a.approval).toMatchObject({ by: "Seofonic, pre-authorized by Asha", auto: true });
    expect(a.state).toBe("scheduled");
    const result = await publishByWebhook(state, id, a.approval!.by, NOW, { fetcher: ok, via: "schedule" });
    expect(result.ok).toBe(true);
    expect(state.articles[0].state).toBe("published");
  });

  it("waits for a person when the date hasn't come, or with no webhook", () => {
    const later = autonomous(true);
    ready(later, "2026-12-30");
    expect(autoPublishable(later, TODAY)).toEqual([]);
    const noHook = autonomous(true, { publishing: { kind: "manual" } });
    ready(noHook);
    expect(autoPublishable(noHook, TODAY)).toEqual([]);
  });

  it("never auto-publishes health, legal or money articles, or ones taken down before", () => {
    const state = autonomous(true);
    const id = ready(state);
    const a = state.articles[0];
    state.articles[0] = { ...a, qa: { ...a.qa, ymylReviewRequired: true } };
    expect(decide(state, "auto_publish", { article: state.articles[0], today: TODAY })).toMatchObject({ allowed: false });
    state.articles[0] = { ...a, publication: { method: "webhook", url: null, externalId: null, deliveryId: "d", at: "x", by: "y", withdrawnAt: "z" } };
    expect(autoPublishable(state, TODAY)).toEqual([]);
    expect(id).toBeTruthy();
  });

  it("drops Seofonic's own approvals when the pre-authorization ends", () => {
    const state = autonomous(true);
    const id = ready(state);
    autoApprove(state, id, NOW, TODAY);
    state.agentMode = "supervised";
    state.agentSettings = agentSettingsFor("supervised", { autoPublish: true }, "Asha", NOW);
    expect(state.agentSettings.autoPublish).toBe(false);
    applyModeToArticles(state, NOW);
    expect(state.articles[0].approval).toBeUndefined();
    expect(state.articles[0].state).toBe("pending approval");
  });

  it("still needs a separate confirmation to take a post down", () => {
    expect(decide(autonomous(true), "unpublish")).toMatchObject({ allowed: false });
  });
});

describe("in every mode", () => {
  it("never changes redirects, canonical tags or robots rules itself", () => {
    for (const m of ["advisory", "supervised", "autonomous"] as const)
      expect(decide(baseState(m), "high_risk_site_change").allowed).toBe(false);
  });

  it("marks those fixes as high-risk in the Action list", () => {
    expect(highRiskOf("allow_ai_crawlers")).toMatch(/robots/);
    expect(highRiskOf("merge_pages")).toMatch(/redirect/);
    expect(highRiskOf("fix_technical", "iss-canonical")).toMatch(/canonical/);
    expect(highRiskOf("fix_technical", "iss-title")).toBeUndefined();
  });

  it("reads a missing or unknown mode as supervised", () => {
    expect(modeOf({ agentMode: "anything" as AgentMode })).toBe("supervised");
    expect(tidyState(baseState("bogus" as AgentMode)).agentMode).toBe("supervised");
  });

  it("tells the assistant it can't change anything", () => {
    expect(modeBrief(baseState("autonomous")).assistantCanChangeThings).toBe(false);
    expect(modeBrief(baseState("autonomous")).preauthorized).toEqual([]);
  });
});
