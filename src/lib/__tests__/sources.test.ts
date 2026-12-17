import { generateKeyPairSync, createVerify } from "node:crypto";
import { describe, expect, it } from "vitest";
import { evaluateArticleQa, fleschReadingEase } from "@/lib/content/qa";
import { computeOpportunityScore } from "@/lib/keywords/engine";
import { bakery } from "@/lib/engine/__fixtures__/bakery";
import { collectDataset, countryOf, gatewayWriter, siteFrom } from "@/lib/engine/collect";
import { fromScans, readGemini } from "@/lib/engine/sources/aiAnswers";
import { configured, sourceStatesFromEnv } from "@/lib/engine/sources/env";
import { toKeywordIdeas } from "@/lib/engine/sources/googleAds";
import { toLabResult } from "@/lib/engine/sources/pagespeed";
import { propertyFor, readServiceAccount, serviceAccountJwt, toQueryDays } from "@/lib/engine/sources/searchConsole";
import type { WorkspaceState } from "@/lib/types";

const site = bakery().site;

describe("Search Console", () => {
  const row = (date: string, query: string, impressions = 10) => ({
    keys: [date, query, "https://maplecrumb.example/cakes"],
    clicks: 1,
    impressions,
    ctr: 0.1,
    position: 4,
  });

  it("marks the last three days provisional, tags branded queries and drops empty rows", () => {
    const days = toQueryDays(
      [row("2026-11-27", "eggless cake"), row("2026-11-28", "maple crumb bakery"), row("2026-11-30", "cake"), row("2026-11-30", "x", 0)],
      ["Maple Crumb"],
    );
    expect(days).toHaveLength(3);
    expect(days.map((d) => d.provisional)).toEqual([false, true, true]);
    expect(days[1].branded).toBe(true);
    expect(days[0].branded).toBe(false);
  });

  it("uses a domain property unless one is given", () => {
    expect(propertyFor("https://www.maplecrumb.example/")).toBe("sc-domain:maplecrumb.example");
    expect(propertyFor("maplecrumb.example", "https://maplecrumb.example/")).toBe("https://maplecrumb.example/");
  });

  it("signs a JWT the service account's public key verifies", () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const sa = readServiceAccount(JSON.stringify({ client_email: "seo@proj.iam.gserviceaccount.com", private_key: pem.replace(/\n/g, "\\n") }))!;
    expect(sa.private_key).toContain("\n");
    const jwt = serviceAccountJwt(sa, "scope", 1_000);
    const [h, c, s] = jwt.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "RS256", typ: "JWT" });
    expect(JSON.parse(Buffer.from(c, "base64url").toString())).toMatchObject({ iss: sa.client_email, iat: 1000, exp: 4600 });
    const ok = createVerify("RSA-SHA256").update(`${h}.${c}`).verify(publicKey, Buffer.from(s, "base64url"));
    expect(ok).toBe(true);
    expect(readServiceAccount("not json")).toBeNull();
  });
});

describe("Google Ads keyword ideas", () => {
  it("keeps Google's figures, converts bids from micros, and never assumes relevance", () => {
    const [a, b] = toKeywordIdeas(
      [
        { text: "eggless cake", keywordIdeaMetrics: { avgMonthlySearches: "2900", competition: "MEDIUM", lowTopOfPageBidMicros: "450000", highTopOfPageBidMicros: "1230000" } },
        { text: "cake shop", keywordIdeaMetrics: {} },
        {},
      ],
      { country: "GB", language: "en", fetchedMonth: "2026-12" },
    ).concat();
    expect(a).toMatchObject({ avgMonthlySearches: 2900, competition: "MEDIUM", bidLow: 0.45, bidHigh: 1.23, relevant: null });
    expect(b).toMatchObject({ avgMonthlySearches: null, competition: "UNSPECIFIED", bidLow: null });
  });
});

describe("PageSpeed lab test", () => {
  it("lists only savings of 300 ms or more, largest first", () => {
    const lab = toLabResult(
      "https://maplecrumb.example/",
      {
        lighthouseResult: {
          categories: { performance: { score: 0.42 } },
          audits: {
            "largest-contentful-paint": { numericValue: 5200 },
            "render-blocking-resources": { title: "Remove render-blocking resources", details: { type: "opportunity", overallSavingsMs: 900 } },
            "uses-webp-images": { title: "Serve images in modern formats", details: { type: "opportunity", overallSavingsMs: 1800 } },
            "unminified-css": { title: "Minify CSS", details: { type: "opportunity", overallSavingsMs: 120 } },
          },
        },
      },
      "2026-12-03",
    )!;
    expect(lab.performance).toBe(42);
    expect(lab.lcpMs).toBe(5200);
    expect(lab.opportunities).toEqual(["Serve images in modern formats", "Remove render-blocking resources"]);
    expect(toLabResult("x", {}, "2026-12-03")).toBeNull();
  });
});

describe("AI answers", () => {
  const prompt = { id: "p1", text: "best eggless cake in Leeds", topic: "Cakes", source: "user" as const, approved: true };

  it("reads a grounded Gemini answer, with the cited site from each source's title", () => {
    const a = readGemini(
      {
        modelVersion: "gemini-2.5-flash",
        candidates: [
          {
            content: { parts: [{ text: "Maple Crumb and Butterbloom both bake eggless cakes." }] },
            groundingMetadata: {
              groundingChunks: [
                { web: { uri: "https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc", title: "butterbloom.example" } },
              ],
            },
          },
        ],
      },
      prompt,
      site,
      "2026-12-03",
    );
    expect(a.ok).toBe(true);
    expect(a.mentioned).toBe(true);
    expect(a.siteCited).toBe(false);
    expect(a.citedUrls).toEqual(["https://butterbloom.example"]);
    expect(a.competitorsCited.length).toBe(1);
  });

  it("counts an answer with no sources as failed, not as a miss", () => {
    const a = readGemini({ candidates: [{ content: { parts: [{ text: "Try a local bakery." }] } }] }, prompt, site, "2026-12-03");
    expect(a.ok).toBe(false);
    expect(a.mentioned).toBe(false);
  });

  it("turns ChatGPT scans into prompts and answers, failed runs included", () => {
    const { prompts, answers } = fromScans(
      [
        {
          date: "2026-12-01T10:00:00Z",
          project: { category: "", feature: "", brand: "Maple Crumb", domain: "maplecrumb.example", competitors: "", prompts: ["best eggless cake in Leeds", "custom birthday cakes Leeds"] },
          rows: [
            { prompt: "best eggless cake in Leeds", model: "gpt-5-mini", id: "r1", text: "…", citations: [{ url: "https://butterbloom.example/cakes", start: 0, end: 1 }], mentioned: false, cited: false, others: ["Butterbloom"] },
          ],
          failed: ["custom birthday cakes Leeds"],
        },
      ],
      site,
    );
    expect(prompts).toHaveLength(2);
    expect(answers.map((a) => a.ok)).toEqual([true, false]);
    expect(answers[0]).toMatchObject({ engine: "chatgpt", runAt: "2026-12-01", competitorsMentioned: ["Butterbloom"] });
  });
});

describe("Which sources are connected", () => {
  it("names the Vercel variables for each source that isn't connected", () => {
    const states = sourceStatesFromEnv({ CRUX_API_KEY: "k" }, "2026-12-03");
    const byId = Object.fromEntries(states.map((s) => [s.source, s]));
    expect(byId.crux.status).toBe("connected");
    expect(byId.pagespeed.status).toBe("connected");
    expect(byId.search_console).toMatchObject({ status: "not_connected", envVars: ["GOOGLE_SERVICE_ACCOUNT_JSON"] });
    expect(byId.google_ads.status).toBe("not_connected");
    expect(byId.google_ads.status === "not_connected" && byId.google_ads.envVars).toContain("GOOGLE_ADS_DEVELOPER_TOKEN");
  });

  it("needs an AI key as well as the scan token for AI sampling", () => {
    expect(configured("ai_sampling", { SEO_SCAN_TOKEN: "t" })).toBe(false);
    expect(configured("ai_sampling", { SEO_SCAN_TOKEN: "t", GEMINI_API_KEY: "g" })).toBe(true);
    expect(gatewayWriter({})).toBeNull();
  });
});

describe("Collecting a workspace's data", () => {
  const audit = bakery().pages[0];
  const state = {
    organizationName: "Maple Crumb",
    websiteDomain: "https://maplecrumb.example",
    marketLocale: "Leeds, United Kingdom",
    businessProfile: [{ key: "brand_name", value: "Maple Crumb", status: "verified" }],
    latestAudit: audit,
    keywords: [{ keyword: "eggless cake", mappedUrl: "https://maplecrumb.example/cakes" }],
    competitors: [{ domain: "butterbloom.example", type: "business" }],
    scans: [],
  } as unknown as WorkspaceState;

  it("reads the country from free text", () => {
    expect(countryOf("Leeds, United Kingdom")).toBe("GB");
    expect(countryOf("Pune, India")).toBe("IN");
    expect(countryOf("Somewhere")).toBe("");
    expect(siteFrom(state)).toMatchObject({ domain: "maplecrumb.example", brandName: "Maple Crumb", country: "GB" });
  });

  it("says why each source has no data when no keys are set, and calls nothing", async () => {
    const data = await collectDataset(state, { today: "2026-12-03", env: {} });
    const byId = Object.fromEntries(data.sources.map((s) => [s.source, s.status]));
    expect(byId).toMatchObject({
      crawl: "connected",
      search_console: "not_connected",
      google_ads: "not_connected",
      ai_sampling: "not_connected",
    });
    expect(data.queryDays).toEqual([]);
    expect(data.keywords).toEqual([]);
  });

  it("marks only the user's own keywords as relevant", async () => {
    const env = {
      GOOGLE_ADS_DEVELOPER_TOKEN: "a",
      GOOGLE_ADS_CUSTOMER_ID: "b",
      GOOGLE_ADS_CLIENT_ID: "c",
      GOOGLE_ADS_CLIENT_SECRET: "d",
      GOOGLE_ADS_REFRESH_TOKEN: "e",
    };
    const data = await collectDataset(state, {
      today: "2026-12-03",
      env,
      fetchers: {
        keywordIdeas: async () =>
          toKeywordIdeas([{ text: "Eggless cake" }, { text: "cake delivery" }], { country: "GB", language: "en", fetchedMonth: "2026-12" }),
      },
    });
    expect(data.keywords.map((k) => [k.keyword, k.relevant, k.mappedPage])).toEqual([
      ["Eggless cake", true, "https://maplecrumb.example/cakes"],
      ["cake delivery", null, null],
    ]);
  });

  it("records a source error instead of failing the run", async () => {
    const data = await collectDataset(state, {
      today: "2026-12-03",
      env: { GOOGLE_SERVICE_ACCOUNT_JSON: "{}" },
      ownershipVerified: true,
      fetchers: {
        queryDays: async () => {
          throw Error("The service account isn’t a user on this Search Console property.");
        },
      },
    });
    expect(data.sources.find((s) => s.source === "search_console")).toMatchObject({ status: "error" });
  });

  it("shows a failed PageSpeed lab test as an error, not as skipped", async () => {
    const slow = {
      ...audit,
      signals: {
        ...audit.signals!,
        fieldData: {
          scope: "page" as const,
          key: audit.url,
          collectedTo: "2026-12-01",
          lcp: { p75: 5200, rating: "poor" as const },
          inp: null,
          cls: null,
        },
        fieldDataStatus: "ok" as const,
      },
    };
    const data = await collectDataset({ ...state, latestAudit: slow } as WorkspaceState, {
      today: "2026-12-03",
      env: {},
      fetchers: {
        lab: async () => {
          throw Error("PageSpeed Insights answered HTTP 429.");
        },
      },
    });
    expect(data.sources.find((s) => s.source === "pagespeed")).toMatchObject({
      status: "error",
      reason: "PageSpeed Insights answered HTTP 429.",
    });
  });
  it("runs the lab test on every analysis when a PageSpeed key is set", async () => {
    const seen: (string | undefined)[] = [];
    const lab = async (url: string, key?: string) => {
      seen.push(key);
      return { url, fetchedAt: "2026-12-03T10:00:00Z", performance: 40, lcpMs: 5100, tbtMs: 900, cls: 0.02, opportunities: [] };
    };
    const none = await collectDataset(state, { today: "2026-12-03", env: {}, fetchers: { lab } });
    expect(seen).toEqual([]);
    expect(none.sources.find((s) => s.source === "pagespeed")).toMatchObject({ status: "not_enough_data" });
    const keyed = await collectDataset(state, { today: "2026-12-03", env: { PAGESPEED_API_KEY: "k" }, fetchers: { lab } });
    expect(seen).toEqual(["k"]);
    expect(keyed.lab).toHaveLength(1);
    expect(keyed.sources.find((s) => s.source === "pagespeed")).toMatchObject({ status: "connected" });
  });
});

describe("Content score", () => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => (i % 2 ? "cake" : "bakes")).join(" ");
  const base = {
    title: "Eggless chocolate cake",
    seoTitle: "Eggless chocolate cake recipe for birthdays",
    metaDescription: "A rich eggless chocolate cake that stays moist for three days, with a simple ganache and tips for birthdays.",
    primaryKeyword: "eggless chocolate cake",
    sources: [],
  };

  it("never shows a number for evidence, intent or originality", () => {
    const qa = evaluateArticleQa({ ...base, bodyMarkdown: "## Ingredients\n## Method\neggless chocolate cake " + words(200) });
    expect(qa.factualEvidence).toBeNull();
    expect(qa.intent).toBeNull();
    expect(qa.originality).toBeNull();
    expect(Object.keys(qa.notMeasured ?? {})).toHaveLength(3);
  });

  it("leaves readability out for short drafts, and averages only what it measured", () => {
    expect(fleschReadingEase(words(50))).toBeNull();
    const short = evaluateArticleQa({ ...base, bodyMarkdown: "eggless chocolate cake " + words(20) });
    expect(short.readability).toBeNull();
    expect(short.weightedScore).toBeGreaterThan(0);
    expect(short.weightedScore).toBeLessThanOrEqual(100);
  });
});

describe("Keyword score", () => {
  it("leaves missing signals out instead of filling in made-up values", () => {
    const full = computeOpportunityScore({ avgMonthlySearches: 1000, businessRelevance: 90, intent: "commercial", organicDifficultyEstimate: 30, hasExistingPage: false });
    const partial = computeOpportunityScore({ avgMonthlySearches: null, businessRelevance: null, intent: "commercial", organicDifficultyEstimate: null, hasExistingPage: false });
    expect(full.confidence).toBe("high");
    expect(partial.confidence).toBe("reduced");
    // Only intent and the content gap are known, both from the phrase itself: no score.
    expect(partial.score).toBeNull();
    // With searches but no page checked, the content gap is left out too.
    const unchecked = computeOpportunityScore({ avgMonthlySearches: 1000, businessRelevance: null, intent: "commercial", organicDifficultyEstimate: null, hasExistingPage: null });
    // Searches (75) and intent (85) only: (0.2*75 + 0.2*85) / 0.4.
    expect(unchecked.score).toBe(Math.round((0.2 * 75 + 0.2 * 85) / 0.4));
  });
});
