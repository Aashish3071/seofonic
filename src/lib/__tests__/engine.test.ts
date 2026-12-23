/**
 * The analysis engine against the worked example in the design doc
 * ("Seofonic: how the analysis becomes actions"), plus a passing and a
 * failing case for every rule.
 */
import { describe, expect, it } from "vitest";
import {
  AFTER_END,
  CAKE_PAGE,
  COMPETITOR,
  END,
  FOOD_BLOG_LIST,
  HOME_HTML,
  ROBOTS_OPEN,
  SITE,
  SOURDOUGH_PAGE,
  auditPage,
  bakery,
  bakeryWith,
  spread,
} from "@/lib/engine/__fixtures__/bakery";
import { ratesByEngine, shareOfVoice } from "@/lib/engine/aiRates";
import { bandFor, buildCurve } from "@/lib/engine/ctrCurve";
import { addDrafts, checkTitleDraft, robotsDraft, schemaDraft, unsupportedNumbers, type Writer } from "@/lib/engine/drafts";
import { describeMetric, displayable, metric, notAvailable } from "@/lib/engine/metric";
import type { Dataset } from "@/lib/engine/model";
import { confidenceOf, prioritise } from "@/lib/engine/recommend";
import { A1, A2, A3, A4, A5, A6, A7 } from "@/lib/engine/rules/ai";
import type { Rule, RuleResult } from "@/lib/engine/rules/rule";
import { T1, T2, T3, T4, T5, T6, T7, T8 } from "@/lib/engine/rules/traditional";
import { analyse, contextFor, markAction } from "@/lib/engine/run";
import { isBranded, lastFinalDay, pairs, window28 } from "@/lib/engine/searchData";
import { quantile, roundForDisplay, wilson } from "@/lib/engine/stats";
import { contentWords, jaccard } from "@/lib/engine/text";

const TODAY = "2026-12-04";
const run = (rule: Rule, data: Dataset = bakery()): RuleResult => rule.run(contextFor(data));
const findings = (rule: Rule, data?: Dataset) => {
  const r = run(rule, data);
  if (r.status !== "ran") throw new Error(`${rule.id} did not run: ${r.reason}`);
  return r.findings;
};

describe("tagged numbers", () => {
  it("shows a number only with its label, source and period", () => {
    const m = metric(2400, "impressions", "measured", "search_console", { from: "2026-11-03", to: END });
    expect(displayable(m)).toBe(true);
    expect(describeMetric(m)).toBe(
      "2,400 impressions (Measured, Google Search Console, 3 Nov 2026 to 30 Nov 2026)",
    );
    expect(displayable(metric(5, "clicks", "measured", "search_console", null))).toBe(false);
    const missing = notAvailable("%", "ai_sampling", "Needs 30 answers, has 12.");
    expect(displayable(missing)).toBe(false);
    expect(describeMetric(missing)).toBe("Not available: Needs 30 answers, has 12.");
  });

  it("rounds forecasts so they don't look more precise than they are", () => {
    expect(roundForDisplay(50.4)).toBe(50);
    expect(roundForDisplay(112.8)).toBe(110);
    expect(roundForDisplay(1234)).toBe(1200);
  });

  it("uses linear-interpolated quantiles", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3, 4], 0.25)).toBeCloseTo(1.75);
  });
});

describe("search data", () => {
  it("leaves out the last three days Google may still change", () => {
    const d = bakery();
    expect(lastFinalDay(d.queryDays, d.asOf)).toBe(END);
    const cake = pairs(d.queryDays, window28(END)).find((p) => p.page === CAKE_PAGE)!;
    expect(cake.impressions).toBe(2400);
    expect(cake.clicks).toBe(41);
    expect(cake.position).toBeCloseTo(4.2);
  });

  it("marks branded searches", () => {
    expect(isBranded("maple crumb bakery baner", ["Maple Crumb Bakery"])).toBe(true);
    expect(isBranded("maplecrumb cakes", ["Maple Crumb"])).toBe(true);
    expect(isBranded("eggless chocolate cake pune", ["Maple Crumb"])).toBe(false);
  });

  it("builds the site's own click-rate curve from non-branded pairs only", () => {
    const curve = buildCurve(pairs(bakery().queryDays, window28(END)));
    const band = curve["4-5"];
    expect(band).toMatchObject({ status: "ok", pairs: 38 });
    if (band.status !== "ok") throw new Error();
    expect(band.median).toBeCloseTo(0.051);
    expect(band.p25).toBeCloseTo(0.038);
    expect(band.p75).toBeCloseTo(0.064);
    // Branded home-page searches sit at position 1 and are left out, so that band has no data.
    expect(curve["1"]).toMatchObject({ status: "not_enough_data", pairs: 0, need: 30 });
    expect(bandFor(4.4)).toBe("4-5");
    expect(bandFor(7.8)).toBe("6-10");
    expect(bandFor(24)).toBeNull();
  });

  it("groups words simply", () => {
    expect(contentWords("Eggless cakes and bakes in Pune")).toEqual(["eggless", "cake", "bake", "pune"]);
    expect(jaccard(["a", "b"], ["b", "c"])).toBeCloseTo(1 / 3);
  });
});

describe("AI answer sampling", () => {
  it("reports each engine's rate with its sample size and 95% range", () => {
    const [chatgpt, gemini] = ratesByEngine(bakery().answers);
    expect(chatgpt).toMatchObject({ engine: "chatgpt", answers: 70, failed: 2 });
    expect(gemini).toMatchObject({ engine: "gemini", answers: 69, failed: 3 });
    expect(chatgpt.mentionRate.value).toBeCloseTo(0.1);
    expect(chatgpt.mentionRate.range!.map((x) => Math.round(x * 100))).toEqual([5, 19]);
    expect(Math.round(gemini.mentionRate.value! * 100)).toBe(17);
    expect(gemini.mentionRate.range!.map((x) => Math.round(x * 100))).toEqual([10, 28]);
    expect(chatgpt.mentionRate.label).toBe("sampled");
  });

  it("shows no rate below 30 successful answers", () => {
    const few = bakery().answers.filter((a) => a.engine === "chatgpt").slice(0, 20);
    expect(ratesByEngine(few)[0].mentionRate).toMatchObject({ value: null, label: "not_available" });
    expect(shareOfVoice(few).value).toBeNull();
  });

  it("computes a Wilson interval", () => {
    const [lo, hi] = wilson(11, 30);
    expect(lo).toBeGreaterThan(0.2);
    expect(hi).toBeLessThan(0.55);
  });
});

describe("traditional rules", () => {
  it("T1 finds the cake page's low click rate and forecasts 50 to 110 more clicks", () => {
    const [f] = findings(T1);
    expect(f.subject).toEqual({ page: CAKE_PAGE, query: "eggless chocolate cake pune" });
    // 2,400 impressions times the gap to the site's own middle half (3.8% to 6.4%).
    expect(f.data.gainLow as number).toBeCloseTo(2400 * 0.038 - 41);
    expect(f.data.gainHigh as number).toBeCloseTo(2400 * 0.064 - 41);
    expect(confidenceOf(f)).toBe("high");
  });

  it("T1 stays quiet when the click rate is normal, and skips without a curve", () => {
    const fixed = bakeryWith((d) => {
      d.queryDays = d.queryDays.filter((r) => r.page !== CAKE_PAGE);
      d.queryDays.push(...spread("eggless chocolate cake pune", CAKE_PAGE, END, 2400, 120, 4.2));
    });
    expect(findings(T1, fixed)).toHaveLength(0);
    const thin = bakeryWith((d) => {
      d.queryDays = d.queryDays.filter((r) => !r.page.includes("/menu/") || r.page.endsWith("/croissant"));
    });
    const r = run(T1, thin);
    expect(r.status).toBe("not_enough_data");
  });

  it("T2 finds a page just off page one, and ignores the rest", () => {
    expect(findings(T2)).toHaveLength(0);
    const near = bakeryWith((d) =>
      d.queryDays.push(...spread("rye bread delivery", `${SITE}/breads/rye`, END, 450, 6, 12)),
    );
    const [f] = findings(T2, near);
    expect(f.subject.query).toBe("rye bread delivery");
    expect(f.severity).toBe("medium");
  });

  it("T3 finds the missing birthday cake page and adds Google Ads demand as an estimate", () => {
    const [f] = findings(T3);
    expect(f.data.impressions).toBe(1900);
    expect(f.data.bestPage).toBe(`${SITE}/`);
    expect(Math.round(f.data.bestPosition as number)).toBe(24);
    expect(f.data.adsVolume).toBe(2900);
    const ads = f.evidence.find((e) => "metric" in e && e.metric.source === "google_ads")!;
    expect("metric" in ads && ads.metric.label).toBe("estimated");
  });

  it("T3 says nothing when a page already ranks for the group", () => {
    const ranked = bakeryWith((d) => {
      d.queryDays = d.queryDays.filter((r) => !r.query.includes("birthday"));
      d.queryDays.push(...spread("birthday cake pune", `${SITE}/cakes/birthday`, END, 1900, 60, 6));
    });
    expect(findings(T3, ranked)).toHaveLength(0);
  });

  it("T3 uses an Ads keyword you marked relevant even without Search Console", () => {
    const noGsc = bakeryWith((d) => (d.queryDays = []));
    const [f] = findings(T3, noGsc);
    expect(f.usesEstimates).toBe(true);
    expect(confidenceOf(f)).toBe("low");
  });

  it("T4 finds two pages taking turns for one search", () => {
    expect(findings(T4)).toHaveLength(0);
    const swap = bakeryWith((d) => {
      for (const row of spread("sourdough starter", `${SITE}/blog/starter`, END, 300, 9, 6)) d.queryDays.push(row);
      const other = spread("sourdough starter", `${SITE}/breads/sourdough`, END, 280, 7, 7);
      other.forEach((r, i) => (r.position = i % 2 ? 5 : 7));
      d.queryDays.push(...other);
    });
    const [f] = findings(T4, swap);
    expect(f.subject.query).toBe("sourdough starter");
  });

  it("T5 finds the sourdough post losing 120 clicks against a year earlier", () => {
    const [f] = findings(T5);
    expect(f.subject.page).toBe(SOURDOUGH_PAGE);
    expect(f.data).toMatchObject({ clicksNow: 140, clicksYearAgo: 260, clicksPrev: 250, lost: 120, serpChange: false });
    expect(confidenceOf(f)).toBe("medium");
  });

  it("T5 needs a year of data, and ignores small drops", () => {
    const noYear = bakeryWith((d) => (d.queryDays = d.queryDays.filter((r) => r.date >= "2026-01-01")));
    expect(run(T5, noYear).status).toBe("not_enough_data");
    const steady = bakeryWith((d) => {
      d.queryDays = d.queryDays.filter((r) => !(r.page === SOURDOUGH_PAGE && r.date >= "2026-11-03"));
      d.queryDays.push(...spread("how to store sourdough", SOURDOUGH_PAGE, END, 4000, 230, 3.4));
    });
    expect(findings(T5, steady)).toHaveLength(0);
  });

  it("T6 turns page-check problems into findings and leaves AI checks to the A rules", () => {
    const list = findings(T6);
    expect(list.map((f) => f.data.issueId)).toEqual(["iss-title"]);
    expect(list[0].subject.page).toBe(CAKE_PAGE);
  });

  it("T6 is critical when a page says noindex but still earns impressions", () => {
    const noindex = bakeryWith((d) => {
      d.pages[1] = auditPage(
        CAKE_PAGE,
        HOME_HTML.replace("<head>", '<head><meta name="robots" content="noindex">'),
      );
    });
    const f = findings(T6, noindex).find((x) => x.data.issueId === "iss-indexability")!;
    expect(f.severity).toBe("critical");
  });

  it("T7 needs Google's speed data and flags a poor site", () => {
    expect(run(T7, bakeryWith((d) => (d.speedStatus = "not_configured"))).status).toBe("not_enough_data");
    expect(run(T7).status).toBe("not_enough_data");
    const slow = bakeryWith((d) => {
      d.speedStatus = "ok";
      d.speed = {
        scope: "site",
        key: SITE,
        collectedTo: "2026-11-28",
        lcp: { p75: 5200, rating: "poor" } as never,
        inp: { p75: 150, rating: "good" } as never,
        cls: { p75: 0.05, rating: "good" } as never,
      };
    });
    const [f] = findings(T7, slow);
    expect(f.data.poor).toEqual(["lcp"]);
  });

  it("T8 shows a slow lab test only while Google has no real-visitor data", () => {
    const labRun = { url: `${SITE}/`, fetchedAt: "2026-12-01T09:00:00Z", performance: 31, lcpMs: 6200, tbtMs: 300, cls: 0.01, opportunities: ["Reduce unused JavaScript"] };
    expect(run(T8).status).toBe("not_enough_data");
    const slowLab = bakeryWith((d) => (d.lab = [labRun]));
    const [f] = findings(T8, slowLab);
    expect(f.data.poor).toEqual(["lcp"]);
    expect(f.why).toContain("lab test");
    for (const e of f.evidence) if ("metric" in e) expect(displayable(e.metric)).toBe(true);
    const fastLab = bakeryWith((d) => (d.lab = [{ ...labRun, lcpMs: 1800 }]));
    expect(findings(T8, fastLab)).toHaveLength(0);
    const withVisitors = bakeryWith((d) => {
      d.lab = [labRun];
      d.speedStatus = "ok";
      d.speed = { scope: "site", key: SITE, collectedTo: "2026-11-28", lcp: { p75: 1900, rating: "good" } as never, inp: null, cls: null };
    });
    expect(run(T8, withVisitors).status).toBe("not_enough_data");
  });
});

describe("AI search rules", () => {
  it("A1 finds the AI search crawlers robots.txt blocks", () => {
    const [f] = findings(A1);
    expect(f.data.blocked).toEqual(["OAI-SearchBot", "PerplexityBot"]);
    expect(f.severity).toBe("critical");
    const open = bakeryWith((d) => (d.pages = [auditPage(`${SITE}/`, HOME_HTML, { robots: ROBOTS_OPEN })]));
    expect(findings(A1, open)).toHaveLength(0);
  });

  it("A2 finds a page with nothing to read before JavaScript runs", () => {
    expect(findings(A2)).toHaveLength(0);
    const shell = bakeryWith((d) =>
      d.pages.push(
        auditPage(`${SITE}/order`, '<html><head><title>Order a cake</title></head><body><div id="__next"></div></body></html>'),
      ),
    );
    expect(findings(A2, shell).map((f) => f.subject.page)).toEqual([`${SITE}/order`]);
  });

  it("A3 finds missing business schema, and passes with linked schema", () => {
    const [f] = findings(A3);
    expect(f.data.hasEntity).toBe(false);
    expect(f.severity).toBe("medium");
    const linked = bakeryWith((d) => {
      d.pages[0] = auditPage(
        `${SITE}/`,
        HOME_HTML.replace(
          '"@type":"WebSite"',
          '"@type":"Bakery","sameAs":["https://www.instagram.com/maplecrumb.example"]',
        ),
      );
    });
    expect(findings(A3, linked)).toHaveLength(0);
  });

  it("A4 stays quiet because the home page answers the eggless question", () => {
    expect(findings(A4)).toHaveLength(0);
  });

  it("A4 finds a question competitors win and the site never answers", () => {
    const noHeading = bakeryWith((d) => {
      // Without the home page's eggless heading, and without the cake page.
      d.pages = [auditPage(`${SITE}/`, HOME_HTML.replace("Eggless cakes and bakes in Pune", "Our story"))];
    });
    const list = findings(A4, noHeading);
    expect(list.map((f) => f.subject.promptId).sort()).toEqual(["e1", "e2"]);
    expect(list[0].usesEstimates).toBe(true);
  });

  it("A5 finds the food blog list cited in 11 of 30 eggless answers", () => {
    const [f] = findings(A5);
    expect(f.data).toMatchObject({ url: FOOD_BLOG_LIST, cited: 11, answers: 30, checked: false });
    const e = f.evidence[0];
    expect("metric" in e && e.metric.sampleSize).toBe(30);
    // The competitor's own site is never suggested as a place to get listed.
    expect(f.data.url).not.toContain(COMPETITOR);
  });

  it("A5 drops a page that already lists the site", () => {
    const listed = bakeryWith((d) =>
      d.listings.push({ url: FOOD_BLOG_LIST, checkedAt: "2026-12-01T00:00:00Z", listsSite: true }),
    );
    expect(findings(A5, listed)).toHaveLength(0);
  });

  it("A6 needs Google's AI Overview data, then finds lost clicks at a steady position", () => {
    expect(run(A6).status).toBe("not_enough_data");
    const ai = bakeryWith((d) => {
      d.queryDays = d.queryDays.filter((r) => r.page !== CAKE_PAGE);
      d.queryDays.push(...spread("eggless chocolate cake pune", CAKE_PAGE, END, 2400, 41, 4.2));
      d.queryDays.push(...spread("eggless chocolate cake pune", CAKE_PAGE, "2026-11-02", 2400, 110, 4.1));
      for (let i = 0; i < 28; i += 1) {
        d.aiReport.push({ page: CAKE_PAGE, date: `2026-11-${String(3 + i).padStart(2, "0")}`, impressions: 20, clicks: 0 });
      }
      d.aiReport.push({ page: CAKE_PAGE, date: "2026-10-20", impressions: 100, clicks: 0 });
    });
    const [f] = findings(A6, ai);
    expect(f.subject.page).toBe(CAKE_PAGE);
  });

  it("A7 flags a missing llms.txt as low priority", () => {
    expect(findings(A7)).toHaveLength(0);
    const none = bakeryWith((d) => (d.pages = [auditPage(`${SITE}/`, HOME_HTML, { llms: null })]));
    const [f] = findings(A7, none);
    expect(f.severity).toBe("low");
  });
});

describe("the owner's list for Maple Crumb Bakery", () => {
  it("matches the design doc's six actions, in order, with fix-by dates", async () => {
    const a = await analyse(bakery(), { today: TODAY });
    expect(a.actions.map((r) => r.ruleId)).toEqual(["A1", "T1", "A3", "T5", "T3", "A5"]);
    expect(a.actions.map((r) => r.fixBy)).toEqual([
      "2026-12-06",
      "2026-12-09",
      "2026-12-14",
      "2026-12-14",
      "2026-12-14",
      "2026-12-25",
    ]);
    expect(a.worthALook).toHaveLength(0);
    const t1 = a.actions[1];
    expect(t1.gain).toMatchObject({ kind: "forecast", low: 50, high: 110, label: "estimated" });
    expect(t1.title).toBe("New title and description for the “Eggless chocolate cake” page");
    // The "title is too short" check on the same page is folded into this action.
    expect(t1.evidence.some((e) => e.what.startsWith("Title tag"))).toBe(true);
    expect(a.actions[3].gain).toMatchObject({ kind: "at_stake", metric: { value: 120 } });
    expect(a.actions[3].title).toBe("Refresh the “How to store sourdough” page");
    // Every number on the list carries its label, source and period.
    for (const r of a.actions)
      for (const e of r.evidence) if ("metric" in e) expect(displayable(e.metric) || e.metric.label === "not_available").toBe(true);
  });

  it("lists the rules that couldn't run and why", async () => {
    const a = await analyse(bakery(), { today: TODAY });
    const skipped = a.ruleRuns.filter((r) => r.status === "not_enough_data").map((r) => r.ruleId);
    expect(skipped).toEqual(["T7", "T8", "T9", "A6"]);
  });

  it("gives the same list for the same data", async () => {
    const one = await analyse(bakery(), { today: TODAY });
    const two = await analyse(bakery(), { today: TODAY });
    expect(two.actions.map((r) => r.id)).toEqual(one.actions.map((r) => r.id));
  });

  it("shows search figures as not available without Search Console", async () => {
    const a = await analyse(bakeryWith((d) => (d.queryDays = [])), { today: TODAY });
    expect(a.scores.search.clicks).toMatchObject({ value: null, label: "not_available" });
    expect(a.ruleRuns.find((r) => r.ruleId === "T1")!.reason).toMatch(/Search Console/);
  });

  it("puts low-confidence items under Worth a look", () => {
    const recs = [
      { id: "a", confidence: "low", blocker: false, gain: { kind: "none" }, severity: "medium", effort: "small", stakeShare: 1 },
      { id: "b", confidence: "high", blocker: false, gain: { kind: "none" }, severity: "low", effort: "small", stakeShare: 0.1 },
    ] as never;
    const { main, worthALook } = prioritise(recs);
    expect(main.map((r) => r.id)).toEqual(["b"]);
    expect(worthALook.map((r) => r.id)).toEqual(["a"]);
  });
});

describe("drafts", () => {
  const good = {
    title: "Eggless Chocolate Cake in Pune, Same-Day Delivery | Maple Crumb",
    description: "Rich eggless chocolate cake baked fresh in Pune, from ₹650. Order by 2 pm for same-day delivery.",
  };
  const pageText = bakery().pages[1].signals!.text;

  it("passes the doc's example title and description", () => {
    expect(good.title).toHaveLength(63);
    const check = checkTitleDraft(good, "eggless chocolate cake pune", [pageText]);
    expect(check).toMatchObject({ ok: true, problems: [] });
  });

  it("rejects a draft that adds numbers the page doesn't have", () => {
    expect(unsupportedNumbers("Rated 4.9 by 500 customers, from ₹650", [pageText])).toEqual(["4.9", "500"]);
    const check = checkTitleDraft({ ...good, description: good.description + " Rated 4.9 stars." }, "eggless chocolate cake pune", [pageText]);
    expect(check.ok).toBe(false);
  });

  it("rejects a draft missing the search words or the right length", () => {
    const noEggless = { title: "Chocolate Cake in Pune | Maple Crumb Bakery", description: "Rich chocolate cake baked fresh in Pune, from ₹650. Order by 2 pm for same-day delivery." };
    expect(checkTitleDraft(noEggless, "eggless chocolate cake pune", [pageText]).problems.join(" ")).toMatch(/eggless/);
    expect(checkTitleDraft({ ...good, title: "Cake" }, "cake", [pageText]).ok).toBe(false);
  });

  it("builds robots.txt lines and schema by code, from verified details only", () => {
    expect(robotsDraft(["OAI-SearchBot", "PerplexityBot"]).content).toContain("User-agent: PerplexityBot\nAllow: /");
    const schema = schemaDraft(bakery())!;
    expect(schema.byAi).toBe(false);
    expect(schema.content).toContain('"@type": "Organization"');
    expect(schema.content).toContain('"areaServed": "Pune"');
    // "Cake orders" is only assumed, so it stays out.
    expect(schema.content).not.toContain("Cake orders");
  });

  it("uses an AI draft only after it passes, and gives up after two failures", async () => {
    const a = await analyse(bakery(), { today: TODAY });
    const writer = (reply: object): Writer => ({ write: async () => JSON.stringify(reply) });
    const [, t1] = await addDrafts(a.actions.slice(0, 2), bakery(), writer(good));
    expect(t1.draft).toMatchObject({ kind: "title_description", byAi: true });
    let calls = 0;
    const liar: Writer = { write: async () => (calls++, JSON.stringify({ ...good, description: good.description + " Rated 4.9." })) };
    const [, t1b] = await addDrafts(a.actions.slice(0, 2), bakery(), liar);
    expect(calls).toBe(2);
    expect(t1b.draft).toBeNull();
    expect(t1b.draftNote).toMatch(/didn’t pass/);
    const [a1, t1c] = await addDrafts(a.actions.slice(0, 2), bakery(), null);
    expect(a1.draft?.kind).toBe("robots");
    expect(t1c.draftNote).toMatch(/AI model key/);
  });
});

describe("measuring again after a fix", () => {
  it("compares the cake page with pages that weren't changed, 28 days later", async () => {
    const first = await analyse(bakery(), { today: TODAY });
    const t1 = first.actions.find((r) => r.ruleId === "T1")!;
    const marked = markAction(first, bakery(), t1.id, "done", "2026-12-02");
    const done = marked.closed.find((r) => r.id === t1.id)!;
    expect(done.baseline!.value).toBeCloseTo(41 / 2400);

    const early = await analyse(bakery({ after: true }), { today: "2026-12-20", previous: marked });
    expect(early.closed.find((r) => r.id === t1.id)!.check!.status).toBe("waiting");

    const later = await analyse(bakery({ after: true }), { today: "2026-12-31", previous: marked });
    const check = later.closed.find((r) => r.id === t1.id)!.check!;
    expect(check.status).toBe("improved");
    expect(check.summary).toContain("from 1.7% to 4.6%");
    expect(check.summary).toContain("moved 0.2 points");
    expect(check.summary).toContain("not proof");
    expect(check.after!.period!.to).toBe(AFTER_END);
  });

  it("checks a crawl fix by running the rule again", async () => {
    const first = await analyse(bakery(), { today: TODAY });
    const a1 = first.actions.find((r) => r.ruleId === "A1")!;
    const marked = markAction(first, bakery(), a1.id, "done", TODAY);
    const fixed = bakeryWith((d) => (d.pages = d.pages.map((p) => auditPage(p.url, p.url === CAKE_PAGE ? "" : HOME_HTML, { robots: ROBOTS_OPEN }))));
    const again = await analyse(fixed, { today: "2026-12-05", previous: marked });
    expect(again.closed.find((r) => r.id === a1.id)!.check!.status).toBe("fixed");
  });

  it("keeps a dismissed action off the list", async () => {
    const first = await analyse(bakery(), { today: TODAY });
    const a5 = first.actions.find((r) => r.ruleId === "A5")!;
    const marked = markAction(first, bakery(), a5.id, "dismissed", TODAY);
    const again = await analyse(bakery(), { today: TODAY, previous: marked });
    expect(again.actions.map((r) => r.ruleId)).not.toContain("A5");
    expect(again.closed.find((r) => r.id === a5.id)!.status).toBe("dismissed");
  });
});
