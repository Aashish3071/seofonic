import { describe, expect, it } from "vitest";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import {
  aiPresence,
  brandWords,
  compareSites,
  competitorDomain,
  isCompetitor,
  pageTopic,
  structureOf,
} from "@/lib/competitors/compare";
import { readCompetitor } from "@/lib/competitors/crawl";
import { buildSerpCheck, serpConfigured, serpKeywords, topResults } from "@/lib/competitors/serp";
import { siteFrom } from "@/lib/engine/collect";
import type { AuditReport, KeywordRecord, WorkspaceState } from "@/lib/types";

const page = (url: string, title: string, h1: string, body = "", head = "") =>
  analyzeHtmlForAudit({
    url,
    statusCode: 200,
    loadTimeMs: 100,
    html: `<!doctype html><html><head><title>${title}</title>${head}</head><body><h1>${h1}</h1>${body}<p>${"word ".repeat(120)}</p></body></html>`,
  }).report;

const schema = (type: string) =>
  `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": type, name: "x" })}</script>`;

const theirs: AuditReport[] = [
  page("https://rival.test/", "Rival Plumbing | Emergency plumbers in Leeds", "Emergency plumbers in Leeds", "", schema("Plumber")),
  page("https://rival.test/boiler-repair", "Boiler repair | Rival Plumbing", "Boiler repair"),
  page("https://rival.test/bathroom-fitting", "Bathroom fitting - Rival Plumbing", "Bathroom fitting", "", schema("FAQPage")),
  page("https://rival.test/contact", "Contact us | Rival Plumbing", "Contact us"),
  page("https://rival.test/boiler-repairs", "Boiler repairs | Rival Plumbing", "Boiler repairs"),
];
const own: AuditReport[] = [
  page("https://www.plumbing.test/", "Leeds Plumbing", "Emergency plumbers in Leeds", "<h2>Boiler repair and servicing</h2>", schema("Plumber")),
];
const meta = { checkedAt: "2026-12-22T10:00:00Z", startUrl: "https://rival.test/", pagesFound: 5, pagesSkipped: 0 };

describe("Competitor page topics", () => {
  const brand = brandWords("Rival Plumbing", "rival.test");
  it("reads the main heading, or else the part of the title that isn't the brand", () => {
    expect(pageTopic(theirs[1], brand)).toBe("Boiler repair");
    const noH1 = { ...theirs[1], signals: { ...theirs[1].signals!, h1: "" } };
    expect(pageTopic(noH1, brand)).toBe("Boiler repair");
  });
  it("gives utility pages no topic", () => {
    expect(pageTopic(theirs[3], brand)).toBe("");
  });
});

describe("Comparing a competitor with this website", () => {
  const cmp = compareSites({ name: "Rival Plumbing", domain: "rival.test" }, theirs, own, meta);

  it("finds the topics this website has no page for", () => {
    const gaps = cmp.pages.filter((p) => p.topic && p.covered === false).map((p) => p.topic);
    expect(gaps).toEqual(["Bathroom fitting"]);
    expect(cmp.pages.find((p) => p.topic === "Boiler repair")?.coveredBy).toBe("https://www.plumbing.test/");
  });

  it("counts a repeated topic once and leaves utility pages out", () => {
    expect(cmp.topics).toEqual({ theirs: 3, shared: 2 });
    expect(cmp.overlapPercent).toBe(67);
  });

  it("lists schema types they use and this website doesn't", () => {
    expect(cmp.them.schemaTypes).toContain("FAQPage");
    expect(cmp.schemaTheyHave).toEqual(["FAQPage"]);
  });

  it("is the same every time for the same pages", () => {
    expect(compareSites({ name: "Rival Plumbing", domain: "rival.test" }, theirs, own, meta)).toEqual(cmp);
  });

  it("leaves coverage unknown when this website hasn't been checked", () => {
    const blind = compareSites({ name: "Rival Plumbing", domain: "rival.test" }, theirs, [], meta);
    expect(blind.topics.shared).toBeNull();
    expect(blind.overlapPercent).toBeNull();
    expect(blind.you).toBeNull();
    expect(blind.pages.every((p) => p.covered === null)).toBe(true);
  });

  it("measures structure only from pages read, and unknown with none", () => {
    expect(structureOf(theirs).pages).toBe(5);
    expect(structureOf([])).toMatchObject({ pages: 0, medianWords: null, withSchema: null, llmsTxt: "unknown" });
  });
});

describe("Adding a competitor", () => {
  it("takes a domain or an address and refuses this website", () => {
    expect(competitorDomain("https://www.Rival.test/about", "plumbing.test")).toEqual({ domain: "rival.test" });
    expect(competitorDomain("www.plumbing.test", "plumbing.test")).toHaveProperty("error");
    expect(competitorDomain("127.0.0.1", "plumbing.test")).toHaveProperty("error");
    expect(competitorDomain("rival", "plumbing.test")).toHaveProperty("error");
  });

  it("tells saved competitors from the first version's sample rows", () => {
    expect(isCompetitor({ id: "c1", domain: "rival.test", type: "business", overlapPercent: 64 })).toBe(false);
    expect(isCompetitor({ id: "c1", domain: "rival.test", name: "Rival", type: "business", source: "user", addedAt: "2026-12-22" })).toBe(true);
  });

  it("feeds the AI answer rules with the name the user gave", () => {
    const state = {
      organizationName: "Leeds Plumbing",
      websiteDomain: "https://plumbing.test",
      marketLocale: "",
      businessProfile: [],
      scans: [],
      competitors: [
        { id: "c1", domain: "rival.test", name: "Rival Plumbing", type: "business", source: "user", addedAt: "2026-12-22" },
        { id: "c2", domain: "guide.test", name: "Guide", type: "serp", source: "serp_check", addedAt: "2026-12-22" },
      ],
    } as unknown as WorkspaceState;
    expect(siteFrom(state).competitors).toEqual([{ name: "Rival Plumbing", domain: "rival.test" }]);
  });
});

describe("AI answers naming a competitor", () => {
  it("counts only answers already stored, and is unknown with none", () => {
    const base = { organizationName: "Leeds Plumbing", websiteDomain: "https://plumbing.test" };
    expect(aiPresence({ ...base, scans: [], aiAnswers: [] }, { name: "Rival Plumbing", domain: "rival.test" })).toBeNull();
    const row = (text: string, urls: string[], mentioned: boolean) => ({
      prompt: "q", model: "m", id: "i", text, citations: urls.map((url) => ({ url, start: 0, end: 0 })), mentioned, cited: false, others: [],
    });
    const scans = [{ project: {}, date: "2026-12-01", failed: [], rows: [
      row("Try Rival Plumbing or Leeds Plumbing.", ["https://rival.test/boiler"], true),
      row("Nobody here.", [], false),
    ] }] as unknown as WorkspaceState["scans"];
    expect(aiPresence({ ...base, scans }, { name: "Rival Plumbing", domain: "rival.test" })).toEqual({
      answers: 2, mentioned: 1, cited: 1, youMentioned: 1, youCited: 0,
    });
  });
});

describe("Reading a competitor's site", () => {
  const html = (title: string, links = "") =>
    `<!doctype html><html><head><title>${title}</title></head><body><h1>${title}</h1>${links}<p>${"word ".repeat(100)}</p></body></html>`;
  const site: Record<string, string> = {
    "https://rival.test/": html("Rival home", '<a href="/boiler-repair">Boilers</a><a href="/private">P</a>'),
    "https://rival.test/boiler-repair": html("Boiler repair"),
    "https://rival.test/private": html("Private"),
  };
  const fetchHtml = async (url: string) => {
    if (!site[url]) throw Error("not found");
    return { finalUrl: url, html: site[url], statusCode: 200, loadTimeMs: 50, robotsHeader: "" };
  };

  it("reads pages robots.txt allows, and never looks up speed", async () => {
    const fetched: string[] = [];
    const fetchText = async (url: string) => {
      fetched.push(url);
      return url.endsWith("/robots.txt")
        ? { statusCode: 200, contentType: "text/plain", text: "User-agent: *\nDisallow: /private" }
        : null;
    };
    const read = await readCompetitor("rival.test", {
      fetchers: { fetchHtml: async (u) => (fetched.push(u), fetchHtml(u)), fetchText },
    });
    expect(read.pages.map((p) => p.url)).toEqual(["https://rival.test/", "https://rival.test/boiler-repair"]);
    expect(fetched).not.toContain("https://rival.test/private");
    expect(read.pages[0].checks.find((c) => c.id === "chk-cwv")?.status).not.toBe("pass");
  });

  it("refuses a site whose robots.txt closes it to crawlers", async () => {
    const fetchText = async (url: string) =>
      url.endsWith("/robots.txt") ? { statusCode: 200, contentType: "text/plain", text: "User-agent: *\nDisallow: /" } : null;
    await expect(readCompetitor("rival.test", { fetchers: { fetchHtml, fetchText } })).rejects.toThrow(/robots\.txt/);
  });

  it("refuses a home page that redirects to another website", async () => {
    const away = async () => ({ finalUrl: "https://elsewhere.test/", html: html("Else"), statusCode: 200, loadTimeMs: 1, robotsHeader: "" });
    await expect(readCompetitor("rival.test", { fetchers: { fetchHtml: away, fetchText: async () => null } })).rejects.toThrow(/another website/);
  });
});

describe("Search result competitors", () => {
  it("is off without DataForSEO's keys", () => {
    expect(serpConfigured({})).toBe(false);
    expect(serpConfigured({ DATAFORSEO_LOGIN: "a", DATAFORSEO_PASSWORD: "b" })).toBe(true);
  });

  it("looks up the most searched keywords that aren't about the brand, five at most", () => {
    const kw = (keyword: string, avgMonthlySearches: number | null, branded = false) => ({ keyword, avgMonthlySearches, branded }) as KeywordRecord;
    const list = [kw("a", 10), kw("b", null), kw("c", 900), kw("brand", 5000, true), kw("d", 50), kw("e", 40), kw("f", 30)];
    expect(serpKeywords(list)).toEqual(["c", "d", "e", "f", "a"]);
  });

  it("reads Google's top 10 organic results only", async () => {
    let sent: unknown;
    const fake = (async (_url: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body));
      return new Response(JSON.stringify({ status_code: 20000, tasks: [{ status_code: 20000, result: [{ items: [
        { type: "paid", rank_group: 1, url: "https://ad.test/", domain: "ad.test" },
        { type: "organic", rank_group: 1, url: "https://www.rival.test/boiler", domain: "www.rival.test", title: "Boilers" },
        { type: "organic", rank_group: 11, url: "https://far.test/", domain: "far.test" },
      ] }] }] }));
    }) as unknown as typeof fetch;
    const results = await topResults("boiler repair", "GB", { DATAFORSEO_LOGIN: "a", DATAFORSEO_PASSWORD: "b" }, fake);
    expect(results).toEqual([{ position: 1, url: "https://www.rival.test/boiler", domain: "rival.test", title: "Boilers" }]);
    expect(sent).toEqual([{ keyword: "boiler repair", location_code: 2826, language_code: "en", depth: 10 }]);
  });

  it("groups sites, leaves this website out and keeps failures", () => {
    const check = buildSerpCheck("plumbing.test", "GB", [
      { keyword: "boiler repair", results: [
        { position: 1, url: "https://rival.test/a", domain: "rival.test", title: "A" },
        { position: 2, url: "https://plumbing.test/b", domain: "plumbing.test", title: "B" },
        { position: 3, url: "https://guide.test/c", domain: "guide.test", title: "C" },
      ] },
      { keyword: "bathroom fitting", results: [{ position: 4, url: "https://guide.test/d", domain: "guide.test", title: "D" }] },
      { keyword: "leak", error: "HTTP 500" },
    ], "2026-12-22T00:00:00Z");
    expect(check.domains.map((d) => d.domain)).toEqual(["guide.test", "rival.test"]);
    expect(check.you).toEqual([
      { keyword: "boiler repair", position: 2, url: "https://plumbing.test/b" },
      { keyword: "bathroom fitting", position: null, url: null },
    ]);
    expect(check.failed).toEqual([{ keyword: "leak", reason: "HTTP 500" }]);
    expect(check.keywords).toEqual(["boiler repair", "bathroom fitting"]);
  });
});
