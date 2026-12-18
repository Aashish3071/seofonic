/**
 * The workspace built around the analysis engine: the whole-site check,
 * per-site Search Console, the one to-do list and the weekly re-run.
 */
import { describe, expect, it } from "vitest";
import { choosePages, crawlSite, internalLinks, normalise, readSitemap, sitemapsInRobots } from "@/lib/crawler/site";
import { CAKE_HTML, CAKE_PAGE, HOME_HTML, SITE, auditPage, bakery, bakeryWith } from "@/lib/engine/__fixtures__/bakery";
import { allowedProperty, collectDataset, pagesFor, propertyFor } from "@/lib/engine/collect";
import { T6 } from "@/lib/engine/rules/traditional";
import { analyse, assignAction, contextFor, topSearch } from "@/lib/engine/run";
import { dueForRerun, pickDue } from "@/lib/engine/weekly";
import type { AuditReport, WorkspaceState } from "@/lib/types";

describe("whole-site check: finding pages", () => {
  it("reads sitemap pages and sitemap indexes", () => {
    expect(readSitemap("<urlset><url><loc> https://a.example/x?a=1&amp;b=2 </loc></url></urlset>")).toEqual({
      pages: ["https://a.example/x?a=1&b=2"],
      sitemaps: [],
    });
    expect(readSitemap("<sitemapindex><sitemap><loc><![CDATA[https://a.example/s1.xml]]></loc></sitemap></sitemapindex>")).toEqual({
      pages: [],
      sitemaps: ["https://a.example/s1.xml"],
    });
    expect(sitemapsInRobots("User-agent: *\nSitemap: https://a.example/sitemap.xml\nsitemap:https://a.example/b.xml")).toEqual([
      "https://a.example/sitemap.xml",
      "https://a.example/b.xml",
    ]);
  });

  it("keeps the same site's real pages, shallowest first", () => {
    const picked = choosePages(
      "https://www.a.example/",
      [
        "https://www.a.example/blog/2026/post",
        "https://a.example/about",
        "https://www.a.example/about/",
        "https://other.example/page",
        "https://www.a.example/brochure.pdf",
        "https://www.a.example/search?q=x",
        "https://www.a.example/#top",
        "https://www.a.example/pricing",
      ],
      10,
    );
    expect(picked).toEqual([
      "https://a.example/about",
      "https://www.a.example/pricing",
      "https://www.a.example/blog/2026/post",
    ]);
    expect(normalise("mailto:x@a.example")).toBeNull();
    expect(internalLinks('<a href="/a">A</a><a href="https://b.example/">B</a>', "https://a.example/")).toContain(
      "https://a.example/a",
    );
  });

  it("checks pages from the sitemap, skips what robots.txt closes, and reads speed once", async () => {
    const home = auditPage(`${SITE}/`, HOME_HTML);
    const files: Record<string, string> = {
      [`${SITE}/robots.txt`]: `User-agent: *\nDisallow: /private\nSitemap: ${SITE}/sitemap.xml\n`,
      [`${SITE}/sitemap.xml`]: `<urlset><url><loc>${CAKE_PAGE}</loc></url><url><loc>${SITE}/private/x</loc></url></urlset>`,
    };
    const fetched: string[] = [];
    const check = await crawlSite(`${SITE}/`, {
      fetchers: {
        auditHome: (async () => ({
          page: { finalUrl: `${SITE}/`, html: HOME_HTML, statusCode: 200, loadTimeMs: 100, robotsHeader: "" },
          report: home,
          extractedProfile: [],
        })) as never,
        fetchText: async (url) => (files[url] ? { statusCode: 200, contentType: "text/plain", text: files[url] } : null),
        fetchHtml: async (url) => {
          fetched.push(url);
          return { finalUrl: url, html: CAKE_HTML, statusCode: 200, loadTimeMs: 100, robotsHeader: "" };
        },
      },
    });
    expect(check.sitemap).toBe(`${SITE}/sitemap.xml`);
    expect(fetched).toEqual([CAKE_PAGE]);
    expect(check.pages.map((p) => p.url)).toEqual([`${SITE}/`, CAKE_PAGE]);
    expect(check.skipped).toEqual([{ url: `${SITE}/private/x`, reason: expect.stringContaining("robots.txt") }]);
    const cwv = check.pages[1].checks.find((c) => c.id === "chk-cwv");
    if (cwv) expect(cwv.evidence).toContain("once for the whole site");
  });
});

describe("pages the analysis reads", () => {
  const a = auditPage(`${SITE}/`, HOME_HTML);
  const b = auditPage(CAKE_PAGE, CAKE_HTML);
  const check = { checkedAt: "2026-12-01T00:00:00Z", startUrl: `${SITE}/`, sitemap: null, found: 2, limit: 25, pages: [a, b], skipped: [] };

  it("uses the whole-site check, with a newer single-page check in its place", () => {
    const newer: AuditReport = { ...a, crawledAt: "2026-12-10T00:00:00Z", healthScore: 99 };
    const state = { siteCheck: check, latestAudit: newer } as unknown as WorkspaceState;
    expect(pagesFor(state).map((p) => p.healthScore)).toEqual([99, b.healthScore]);
    expect(pagesFor({ latestAudit: b } as unknown as WorkspaceState)).toEqual([b]);
  });
});

describe("Search Console stays with the website's own domain", () => {
  it("accepts only properties of the same domain", () => {
    expect(allowedProperty("www.stacksgpt.com", "")).toBe("sc-domain:stacksgpt.com");
    expect(allowedProperty("stacksgpt.com", "sc-domain:stacksgpt.com")).toBe("sc-domain:stacksgpt.com");
    expect(allowedProperty("stacksgpt.com", "https://www.stacksgpt.com/blog")).toBe("https://www.stacksgpt.com/");
    expect(allowedProperty("stacksgpt.com", "sc-domain:seofonic.com")).toBeNull();
    expect(allowedProperty("stacksgpt.com", "https://evil.example/")).toBeNull();
  });

  it("never uses the server's property for another customer's site", () => {
    const env = { SEARCH_CONSOLE_PROPERTY: "sc-domain:seofonic.com" };
    expect(propertyFor("seofonic.com", {}, env)).toBe("sc-domain:seofonic.com");
    expect(propertyFor("stacksgpt.com", {}, env)).toBe("sc-domain:stacksgpt.com");
  });

  it("reads nothing until the owner has verified the website", async () => {
    let called = false;
    const state = {
      websiteDomain: "https://maplecrumb.example",
      marketLocale: "Leeds, United Kingdom",
      latestAudit: bakery().pages[0],
      keywords: [],
      competitors: [],
      scans: [],
      businessProfile: [],
    } as unknown as WorkspaceState;
    const data = await collectDataset(state, {
      today: "2026-12-03",
      env: { GOOGLE_SERVICE_ACCOUNT_JSON: "{}" },
      fetchers: {
        queryDays: async () => {
          called = true;
          return [];
        },
      },
    });
    expect(called).toBe(false);
    expect(data.sources.find((s) => s.source === "search_console")).toMatchObject({
      status: "not_connected",
      reason: expect.stringContaining("Verify"),
    });
  });
});

describe("one list for the whole site", () => {
  it("groups the same problem on several pages into one finding", () => {
    const twice = bakeryWith((d) => {
      d.pages.push(auditPage(`${SITE}/cakes/vanilla`, CAKE_HTML));
    });
    const list = T6.run(contextFor(twice));
    if (list.status !== "ran") throw new Error("T6 did not run");
    const title = list.findings.filter((f) => f.data.issueId === "iss-title");
    expect(title).toHaveLength(1);
    expect(title[0].data.pages).toEqual([CAKE_PAGE, `${SITE}/cakes/vanilla`]);
  });

  it("keeps an owner and a date on an action", async () => {
    const analysis = await analyse(bakery(), { today: "2026-12-04", writer: null });
    const id = analysis.actions[0].id;
    const next = assignAction(analysis, id, { owner: "Priya", fixBy: "2026-12-20" });
    expect(next.actions[0]).toMatchObject({ owner: "Priya", fixBy: "2026-12-20" });
    expect(next.actions.slice(1)).toEqual(analysis.actions.slice(1));
    const again = await analyse(bakery(), { today: "2026-12-05", writer: null, previous: next });
    expect(again.actions.find((a) => a.id === id)?.owner).toBe("Priya");
  });

  it("retains deeper StacksGPT searches outside the top 50 without guessing missing positions", () => {
    const data = bakery();
    const page = "https://www.stacksgpt.com/blog";
    const row = { query: "small business website", date: "2026-12-10", page,
      impressions: 10, position: 30, clicks: 1, provisional: false, branded: false };
    data.queryDays = [
      ...Array.from({ length: 51 }, (_, i) => ({ ...row, query: String(i), impressions: 100, position: 10 })),
      row,
      { ...row, query: "unseen", impressions: 0, clicks: 0 },
      { ...row, query: "website builder", position: 45 },
      { ...row, query: "website builder", date: "2026-12-11", position: 25, impressions: 20 },
      { ...row, query: "unfinished", position: 80, provisional: true },
    ];
    const result = topSearch(data, { from: "2026-12-01", to: "2026-12-15" })!;
    expect(result.queries).toHaveLength(50);
    expect(result.depth?.map(b => b.count)).toEqual([51, 1, 1]);
    expect(result.depth?.[2]).toMatchObject({ clicks: 2, impressions: 30,
      rows: [{ query: "website builder", page, position: 950 / 30 }] });
  });

  it("keeps the measured searches and pages for the Performance page", () => {
    const data = bakery();
    const search = topSearch(data, contextFor(data).window)!;
    expect(search.queries.length).toBeGreaterThan(0);
    expect(search.queries[0].impressions).toBeGreaterThanOrEqual(search.queries.at(-1)!.impressions);
    expect(search.pages.some((p) => p.page === CAKE_PAGE)).toBe(true);
    expect(topSearch(data, null)).toBeUndefined();
  });
});

describe("weekly re-run", () => {
  it("runs again when the last analysis is a week old or missing", () => {
    expect(dueForRerun(null, "2026-12-15")).toBe(true);
    expect(dueForRerun("2026-12-09T10:00:00Z", "2026-12-15")).toBe(false);
    expect(dueForRerun("2026-12-08T10:00:00Z", "2026-12-15")).toBe(true);
    const rows = [
      { id: "b", ranAt: "2026-12-01T00:00:00Z" },
      { id: "c", ranAt: "2026-12-14T00:00:00Z" },
      { id: "a", ranAt: null },
    ];
    expect(pickDue(rows, "2026-12-15").map((r) => r.id)).toEqual(["a", "b"]);
  });
});

it("keeps a failed import separate from current evidence and never carries it to another property", async () => {
  const data = bakery();
  const today = data.asOf;
  const property = "sc-domain:" + data.site.domain;
  const previous = await analyse({ ...data, searchProperty: property }, { today });
  expect(previous.search).toBeDefined();
  const failed = { ...data, searchProperty: property, queryDays: [],
    sources: [{ source: "search_console" as const, status: "error" as const, reason: "Unavailable" }] };
  const next = await analyse(failed, {today, previous});
  expect(next.search).toBeUndefined();
  expect(next.window).toBeNull();
  expect(next.previousSearch?.search).toEqual(previous.search);
  const changed = await analyse({...failed, searchProperty: "sc-domain:other.example"}, {today, previous: next});
  expect(changed.previousSearch).toBeUndefined();
});
