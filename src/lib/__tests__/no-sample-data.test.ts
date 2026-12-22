import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import { pageCovers, rescoreKeyword } from "@/lib/keywords/engine";
import { STAND_IN_DETAILS, tidyState } from "@/lib/store/tidy";
import type { KeywordRecord, WorkspaceState } from "@/lib/types";

const bare = `<!doctype html><html><head></head><body><p>Hello</p></body></html>`;
const plumbing = `<!doctype html><html lang="en-GB"><head><title>Emergency plumbers in Leeds</title>
  <meta name="description" content="Boiler repairs and leaks fixed the same day across Leeds." /></head>
  <body><h1>Emergency plumbers in Leeds</h1></body></html>`;

function audit(html: string, url = "https://www.plumbing.test/") {
  return analyzeHtmlForAudit({ url, statusCode: 200, loadTimeMs: 300, html });
}

function keyword(text: string, extra: Partial<KeywordRecord> = {}): KeywordRecord {
  return {
    id: "kw-" + text,
    keyword: text,
    avgMonthlySearches: null,
    advertiserCompetition: "UNKNOWN",
    organicDifficultyEstimate: null,
    tailType: "mid-tail",
    intent: "informational",
    branded: false,
    cluster: "Added manually",
    mappedUrl: null,
    currentGscPosition: null,
    opportunityScore: 77,
    confidence: "reduced",
    source: "seed_analysis",
    refreshedAt: "2026-12-01T00:00:00Z",
    ...extra,
  };
}

function state(extra: Partial<WorkspaceState> = {}): WorkspaceState {
  const { report, extractedProfile } = audit(plumbing);
  return {
    organizationName: "Leeds Plumbing",
    websiteDomain: "https://www.plumbing.test",
    marketLocale: "Leeds, United Kingdom",
    plan: "starter",
    agentMode: "supervised",
    monthlyArticlesUsed: 0,
    monthlyArticlesLimit: 4,
    businessProfile: extractedProfile,
    latestAudit: report,
    keywords: [],
    competitors: [],
    articles: [],
    tasks: [],
    gscMetrics: [],
    recommendations: [],
    integrations: [],
    ...extra,
  };
}

describe("Business details from a website check", () => {
  it("leaves details the page doesn't give empty instead of filling in stand-in text", () => {
    const { extractedProfile } = audit(bare);
    for (const field of extractedProfile) expect(STAND_IN_DETAILS.has(field.value)).toBe(false);
    const byKey = Object.fromEntries(extractedProfile.map((f) => [f.key, f]));
    expect(byKey.conversion_goal.value).toBe("");
    expect(byKey.conversion_goal.status).toBe("assumed");
    expect(byKey.offerings.value).toBe("");
    expect(byKey.positioning.value).toBe("");
    expect(byKey.geography.value).toBe("");
  });

  it("keeps what the page does say", () => {
    const byKey = Object.fromEntries(audit(plumbing).extractedProfile.map((f) => [f.key, f]));
    expect(byKey.positioning.value).toBe("Emergency plumbers in Leeds");
    expect(byKey.offerings.value).toContain("Boiler repairs");
    expect(byKey.geography.value).toBe("en-GB");
  });
});

describe("Saved workspaces are cleared of sample data when read", () => {
  it("empties stand-in business details", () => {
    const s = state({
      businessProfile: [
        {
          key: "conversion_goal",
          label: "Primary Conversion Goal",
          value: "Organic demo requests / free trial signups (verify with owner)",
          status: "verified",
          evidenceUrl: null,
        },
        { key: "brand_name", label: "Brand", value: "Leeds Plumbing", status: "verified", evidenceUrl: null },
      ],
    });
    const tidy = tidyState(s);
    expect(tidy.businessProfile[0]).toMatchObject({ value: "", status: "assumed" });
    expect(tidy.businessProfile[1]).toMatchObject({ value: "Leeds Plumbing", status: "verified" });
  });

  it("empties the old sample panels and the sample approval queue", () => {
    const s = state({
      competitors: [
        { id: "c1", domain: "rival.test", type: "business", overlapPercent: 64, topicGapCount: 9, topMissingTopics: ["x"], observableSchema: [] },
      ] as unknown as WorkspaceState["competitors"],
      gscMetrics: [{ date: "2026-12-01", query: "q", page: "/", clicks: 12, impressions: 400, ctr: 3, position: 8, branded: false }],
      recommendations: [
        { id: "r1", triggerType: "striking_distance_11_20", page: "/", query: null, evidence: "e", recommendedAction: "a", confidence: "high", cooldownUntil: "2026-12-30" },
      ],
      integrations: [
        { id: "google_ads", name: "Google Ads", connected: true, accessLevel: "Basic", lastSyncedAt: "2026-12-01", quotaUsedToday: 42, quotaDailyLimit: 15000 },
      ],
      tasks: [
        { id: "t1", title: "Sample approval", lifecycle: "awaiting_approval", risk: "low", effort: "low", evidence: "made up", targetUrl: null, createdAt: "2026-12-01" },
        { id: "t2", title: "Add a title", lifecycle: "queued", risk: "low", effort: "low", evidence: "check", targetUrl: "https://www.plumbing.test/", createdAt: "2026-12-01", sourceIssueId: "iss-title" },
      ] as unknown as WorkspaceState["tasks"],
    });
    const tidy = tidyState(s);
    expect(tidy.competitors).toEqual([]);
    expect(tidy.gscMetrics).toEqual([]);
    expect(tidy.recommendations).toEqual([]);
    expect(tidy.integrations).toEqual([]);
    expect(tidy.tasks.map((t) => t.id)).toEqual(["t2"]);
  });

  it("keeps competitors the user added", () => {
    const added = { id: "cmp-1", domain: "rival.test", name: "Rival", type: "business" as const, source: "user" as const, addedAt: "2026-12-22T00:00:00Z" };
    expect(tidyState(state({ competitors: [added] })).competitors).toEqual([added]);
  });

  it("drops the score of a keyword with no monthly searches", () => {
    const tidy = tidyState(state({ keywords: [keyword("boiler repair cost leeds")] }));
    expect(tidy.keywords[0].opportunityScore).toBeNull();
  });

  it("keeps everything that was measured or entered", () => {
    const s = state({ keywords: [keyword("boiler repair cost leeds", { avgMonthlySearches: 1000 })] });
    const tidy = tidyState(s);
    expect(tidy.latestAudit).toBe(s.latestAudit);
    expect(tidy.keywords[0].avgMonthlySearches).toBe(1000);
    expect(tidy.keywords[0].opportunityScore).toBeGreaterThan(0);
  });
});

describe("Keyword content gap", () => {
  it("comes from the pages checked, and is unknown before any check", () => {
    const { report } = audit(plumbing);
    expect(pageCovers("emergency plumbers leeds", [report])).toBe(true);
    expect(pageCovers("bathroom fitting", [report])).toBe(false);
    expect(pageCovers("bathroom fitting", [])).toBeNull();
  });

  it("scores a covered phrase lower than an uncovered one with the same searches", () => {
    const { report } = audit(plumbing);
    const covered = rescoreKeyword(keyword("emergency plumbers leeds", { avgMonthlySearches: 500 }), [report]);
    const open = rescoreKeyword(keyword("bathroom fitting leeds", { avgMonthlySearches: 500 }), [report]);
    expect(covered.opportunityScore!).toBeLessThan(open.opportunityScore!);
  });
});

describe("Production code holds no sample workspace", () => {
  const root = path.resolve(__dirname, "../..");
  it("has no workspace design preview with made-up businesses", () => {
    expect(existsSync(path.join(root, "app/app/preview/page.tsx"))).toBe(false);
  });

  it("imports the worked-example fixtures only from tests", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== "__tests__" && entry.name !== "__fixtures__") walk(full);
        } else if (/\.tsx?$/.test(entry.name) && readFileSync(full, "utf8").includes("__fixtures__")) {
          offenders.push(path.relative(root, full));
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });

  it("shows no demo wording in the workspace", () => {
    const dir = path.join(root, "components/workspace");
    for (const file of readdirSync(dir)) {
      const text = readFileSync(path.join(dir, file), "utf8");
      expect(text, file).not.toMatch(/in demo|Sample daily usage|Sample sync|Clear example/);
    }
  });
});

it("keeps only visibility scans belonging to the selected website", () => {
  const scans = ["old.test", "www.plumbing.test"].map((domain) => ({ project: { domain } })) as WorkspaceState["scans"];
  const result = tidyState(state({ websiteDomain: "https://old.test", scans }), "plumbing.test");
  expect(result.websiteDomain).toBe("https://plumbing.test");
  expect(result.scans?.map((s) => s.project.domain)).toEqual(["www.plumbing.test"]);
});

it("does not seed a customer brand in workspace controls or onboarding", () => {
  const root = path.resolve(__dirname, "../..");
  for (const name of ["components/workspace", "app/app"]) {
    const dir = path.join(root, name);
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) {
      expect(readFileSync(path.join(dir, file), "utf8"), file).not.toMatch(/stacks[ -]?gpt/i);
    }
  }
});
