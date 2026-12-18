import { describe, it, expect, vi } from "vitest";
import type { WorkspaceState } from "@/lib/types";
import { discover } from "@/lib/keywords/discover";

const page = (title: string, url = "https://shop.test/") => ({
  pageSummary: { title }, url, checks: [{}], signals: { h1: title, headings: ["Same day flower delivery"] },
});
const state = {
  organizationName: "Florist", websiteDomain: "https://shop.test", keywords: [],
  siteCheck: { pages: [page("Wedding flowers | Florist"), page("Unrelated offers", "https://other.test")] },
} as unknown as WorkspaceState;
const env = Object.fromEntries(["DEVELOPER_TOKEN", "CLIENT_ID", "CLIENT_SECRET", "CUSTOMER_ID", "REFRESH_TOKEN"]
  .map(s => ["GOOGLE_ADS_" + s, "test"]));

describe("keyword discovery", () => {
  it("deduplicates the selected site's phrases and leaves demand unknown", async () => {
    const planner = vi.fn();
    const result = await discover(state, "shop.test", "", env, planner);
    expect(planner).not.toHaveBeenCalled();
    expect(result.items.map(k => k.keyword)).toEqual(["wedding flowers", "same day flower delivery"]);
    expect(result.items.every(k => k.avgMonthlySearches === null && k.opportunityScore === null)).toBe(true);
    expect(result.items.map(k => k.tailType)).toEqual(["short-tail", "long-tail"]);
  });
  it("keeps market-specific estimates and excludes previously saved keywords", async () => {
    const result = await discover(state, "shop.test", "IN", env, async opts => {
      expect(opts.url).toBe("https://shop.test");
      return ["IN", "US"].map(country => ({
        country, language: "en", keyword: country === "IN" ? "Wedding Flowers" : "wrong market",
        avgMonthlySearches: 300, bidHigh: null, bidLow: null, competition: "HIGH" as const,
        fetchedMonth: "2026-12", relevant: null, mappedPage: null,
      }));
    });
    expect(result.items[0]).toMatchObject({ keyword: "wedding flowers", market: "IN", avgMonthlySearches: 300,
      organicDifficultyEstimate: null, source: "google_ads_keyword_planner" });
    expect(result.items).toHaveLength(2);
    expect((await discover({ ...state, keywords: result.items }, "shop.test", "", {})).items).toEqual([]);
  });
  it("keeps local results after a provider error and never exposes credentials", async () => {
    const result = await discover(state, "shop.test", "US", env, async () => { throw Error("private"); });
    expect(result.items).toHaveLength(2);
    expect(result.note).toContain("could not");
    expect(result.note).not.toContain("private");
  });
  it("does not invent suggestions for an empty workspace", async () => {
    expect((await discover({ ...state, siteCheck: undefined }, "shop.test", "", {})).items).toEqual([]);
  });
});
