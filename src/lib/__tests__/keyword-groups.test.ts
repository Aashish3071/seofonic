import { describe, expect, it } from "vitest";
import type { AuditReport, KeywordRecord, WorkspaceState } from "@/lib/types";
import { buildGroups, clusterKeywords, groupsFor, matchByWords } from "@/lib/keywords/groups";
import { mappedPage, rescoreKeyword } from "@/lib/keywords/engine";
import { planCandidates } from "@/lib/content/plan";

let n = 0;
function kw(keyword: string, extra: Partial<KeywordRecord> = {}): KeywordRecord {
  n += 1;
  return {
    id: "k" + n,
    keyword,
    avgMonthlySearches: null,
    advertiserCompetition: "UNKNOWN",
    organicDifficultyEstimate: null,
    tailType: "mid-tail",
    intent: "informational",
    branded: false,
    cluster: "Added manually",
    mappedUrl: null,
    currentGscPosition: null,
    opportunityScore: null,
    confidence: "reduced",
    source: "seed_analysis",
    refreshedAt: "2026-12-23T00:00:00.000Z",
    ...extra,
  };
}

function page(url: string, title: string, h1 = title, headings: string[] = [], noindex = false) {
  return {
    url,
    pageSummary: { title, metaDescription: "" },
    checks: [{}],
    signals: { h1, headings, noindex },
  } as unknown as AuditReport;
}

const pages = [
  page("https://bakery.test/", "Fresh bread and cakes | Bakery"),
  page("https://bakery.test/wedding-cakes", "Wedding cakes made to order", "Wedding cakes"),
  page("https://bakery.test/blog/sourdough-starter", "How to keep a sourdough starter alive", "Sourdough starter guide"),
  page("https://bakery.test/gluten-free", "Gluten free bakes", "Gluten free", [], true),
];

describe("keyword groups", () => {
  it("puts phrases that share their main words in one group, and keeps others apart", () => {
    const groups = clusterKeywords([
      kw("wedding cake prices"),
      kw("wedding cakes"),
      kw("custom wedding cake"),
      kw("sourdough starter"),
      kw("how to feed sourdough starter"),
      kw("birthday cupcakes"),
    ]).map((g) => g.map((k) => k.keyword).sort());
    expect(groups).toHaveLength(3);
    expect(groups).toContainEqual(["custom wedding cake", "wedding cake prices", "wedding cakes"]);
    expect(groups).toContainEqual(["how to feed sourdough starter", "sourdough starter"]);
    expect(groups).toContainEqual(["birthday cupcakes"]);
  });

  it("keeps brand phrases out of topic groups", () => {
    const groups = clusterKeywords([kw("bakery wedding cakes", { branded: true }), kw("wedding cakes")]);
    expect(groups).toHaveLength(2);
  });

  it("names a group by its shortest phrase with the shared words and adds up only known searches", () => {
    const [g] = buildGroups(
      [kw("wedding cake prices", { avgMonthlySearches: 300 }), kw("wedding cakes", { avgMonthlySearches: 900 }), kw("custom wedding cake")],
      pages,
    );
    expect(g.name).toBe("wedding cakes");
    expect(g.mainWords).toEqual(["wedding", "cake"]);
    expect(g.knownSearches).toBe(1200);
    expect(g.withSearches).toBe(2);
    expect(g.keywords).toHaveLength(3);
  });

  it("leaves demand unknown when no phrase has a figure", () => {
    const [g] = buildGroups([kw("birthday cupcakes")], pages);
    expect(g.knownSearches).toBeNull();
    expect(g.withSearches).toBe(0);
  });

  it("suggests the page whose title, heading or address fits, and labels it as a suggestion", () => {
    const groups = buildGroups([kw("wedding cakes"), kw("sourdough starter")], pages);
    const cakes = groups.find((g) => g.name === "wedding cakes")!;
    expect(cakes.page).toMatchObject({ url: "https://bakery.test/wedding-cakes", source: "words" });
    expect(cakes.page!.why).toContain("title");
    const bread = groups.find((g) => g.name === "sourdough starter")!;
    expect(bread.page?.url).toBe("https://bakery.test/blog/sourdough-starter");
  });

  it("finds no page rather than a weak one, and skips pages hidden from search", () => {
    const [cupcakes] = buildGroups([kw("birthday cupcakes")], pages);
    expect(cupcakes.page).toBeNull();
    const [gf] = buildGroups([kw("gluten free bakes")], pages);
    expect(gf.page).toBeNull();
    expect(matchByWords([], pages)).toBeNull();
  });

  it("prefers the page Google showed in Search Console and reports other pages Google showed", () => {
    const [g] = buildGroups([kw("wedding cakes"), kw("wedding cake prices")], pages, [
      { query: "wedding cakes", page: "https://bakery.test/", impressions: 600 },
      { query: "wedding cake prices", page: "https://bakery.test/blog/cake-prices", impressions: 400 },
      { query: "something else", page: "https://bakery.test/other", impressions: 5000 },
    ]);
    expect(g.page).toMatchObject({ url: "https://bakery.test/", source: "search_console", impressions: 600 });
    expect(g.otherGooglePages).toEqual([{ url: "https://bakery.test/blog/cake-prices", impressions: 400 }]);
    expect(g.suggestion?.url).toBe("https://bakery.test/wedding-cakes");
  });

  it("uses the user's pick over every other source, including no page", () => {
    const picked = buildGroups(
      [kw("wedding cakes", { pageChoice: { url: "https://bakery.test/", at: "2026-12-23T10:00:00Z" } })],
      pages,
      [{ query: "wedding cakes", page: "https://bakery.test/blog/x", impressions: 50 }],
    )[0];
    expect(picked.page).toMatchObject({ url: "https://bakery.test/", source: "user" });
    const none = buildGroups([kw("wedding cakes", { pageChoice: { url: null, at: "2026-12-23T10:00:00Z" } })], pages)[0];
    expect(none.page).toBeNull();
    expect(none.userSaidNoPage).toBe(true);
    expect(none.suggestion).toBeNull();
  });

  it("reads Search Console rows from the workspace's latest analysis", () => {
    const state = {
      keywords: [kw("sourdough starter")],
      analysis: { search: { queries: [{ query: "Sourdough Starter", page: "https://bakery.test/", impressions: 90 }] } },
    } as unknown as WorkspaceState;
    expect(groupsFor(state, pages)[0].page).toMatchObject({ url: "https://bakery.test/", source: "search_console" });
  });
});

describe("the user's page pick", () => {
  it("decides the mapped page and the score's content gap", () => {
    const base = kw("birthday cupcakes", { avgMonthlySearches: 100, mappedUrl: "https://bakery.test/old" });
    expect(mappedPage(base)).toBe("https://bakery.test/old");
    expect(mappedPage({ ...base, pageChoice: { url: null, at: "x" } })).toBeNull();
    const withPage = rescoreKeyword({ ...base, pageChoice: { url: "https://bakery.test/", at: "x" } }, pages);
    const noPage = rescoreKeyword({ ...base, pageChoice: { url: null, at: "x" } }, pages);
    // A missing page is a bigger gap to fill, so it scores higher.
    expect(noPage.opportunityScore!).toBeGreaterThan(withPage.opportunityScore!);
  });

  it("sends a topic the user says has no page to the 30-day plan, even if a title seems to cover it", () => {
    const state = {
      keywords: [kw("wedding cakes", { pageChoice: { url: null, at: "x" } }), kw("sourdough starter")],
      siteCheck: { pages },
      articles: [],
    } as unknown as WorkspaceState;
    const topics = planCandidates(state).map((c) => c.topic);
    expect(topics).toContain("wedding cakes");
    expect(topics).not.toContain("sourdough starter");
  });

  it("keeps a picked page's topic out of the plan", () => {
    const state = {
      keywords: [kw("birthday cupcakes", { pageChoice: { url: "https://bakery.test/", at: "x" } })],
      siteCheck: { pages },
      articles: [],
    } as unknown as WorkspaceState;
    expect(planCandidates(state)).toEqual([]);
  });
});
