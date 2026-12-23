import { afterEach, describe, expect, it, vi } from "vitest";
import { randomBytes } from "node:crypto";
import {
  analyticsScope, fetchReport, hostPattern, isProperty, matchingProperties, onDomain, readReport, rootDomain,
  streamsOnDomain, toRows,
} from "@/lib/seo/analytics";
import { consoleScope, exchange, open, seal } from "@/lib/seo/console";
import type { AnalyticsReport, WorkspaceState } from "@/lib/types";

afterEach(() => vi.unstubAllGlobals());

const streams = (...uris: string[]) =>
  Response.json({ dataStreams: [
    ...uris.map((defaultUri) => ({ type: "WEB_DATA_STREAM", webStreamData: { defaultUri } })),
    { type: "ANDROID_APP_DATA_STREAM", androidAppStreamData: { packageName: "test.app" } },
  ] });

const row = (name: string, ...m: (string | undefined)[]) => ({ dimensionValues: [{ value: name }], metricValues: m.map((value) => ({ value })) });

describe("which website a property counts for", () => {
  it("matches the domain and its subdomains, never a look-alike", () => {
    const root = rootDomain("https://www.Bakery.test/menu");
    expect(root).toBe("bakery.test");
    const re = new RegExp(hostPattern(root), "i");
    for (const host of ["bakery.test", "www.bakery.test", "shop.bakery.test"]) expect(re.test(host)).toBe(true);
    for (const host of ["notbakery.test", "bakery.test.evil.test", "bakeryXtest"]) expect(re.test(host)).toBe(false);
    expect(onDomain("shop.bakery.test", root)).toBe(true);
    expect(onDomain("bakery.test.evil.test", root)).toBe(false);
  });

  it("accepts only plain property ids", () => {
    expect(isProperty("properties/123")).toBe(true);
    for (const bad of ["properties/1/../accounts", "accounts/1", "properties/", "properties/12a"]) expect(isProperty(bad)).toBe(false);
  });

  it("keeps only web streams on the website's domain", async () => {
    const fetchFn = vi.fn().mockResolvedValue(streams("https://www.bakery.test", "https://other.test"));
    expect(await streamsOnDomain("t", "properties/1", "bakery.test", fetchFn)).toEqual(["https://www.bakery.test"]);
    expect(fetchFn.mock.calls[0][0]).toContain("/properties/1/dataStreams");
  });

  it("lists only properties that measure this website", async () => {
    const fetchFn = vi.fn(async (url: string) => {
      if (url.includes("accountSummaries"))
        return Response.json({ accountSummaries: [{ displayName: "Bakery Ltd", propertySummaries: [
          { property: "properties/1", displayName: "Bakery site" },
          { property: "properties/2", displayName: "Other site" },
          { property: "properties/3", displayName: "No access" },
        ] }] });
      if (url.includes("properties/1/")) return streams("https://bakery.test/");
      if (url.includes("properties/2/")) return streams("https://other.test/");
      return new Response("denied", { status: 403 });
    });
    const choices = await matchingProperties("t", "bakery.test", fetchFn as unknown as typeof fetch);
    expect(choices).toEqual([{ property: "properties/1", name: "Bakery Ltd · Bakery site", stream: "https://bakery.test/" }]);
  });
});

describe("the traffic report", () => {
  const ok = () => Response.json({ reports: [
    { rows: [row("Organic Search", "120", "80", "6", "0"), row("Direct", "40", "20", "2", "0")], metadata: { currencyCode: "GBP" } },
    { rows: [row("/cakes", "90", "60", "5", "0"), row("(not set)", "3")] },
    { rows: [row("/cakes", "100", "65", "6", "0")], metadata: { samplingMetadatas: [{}] } },
  ] });

  it("reads 28 finished days for this domain only, with organic pages filtered by channel", async () => {
    const fetchFn = vi.fn().mockResolvedValue(ok());
    const report = await fetchReport({ token: "secret", property: "properties/9", propertyName: "Bakery", domain: "www.bakery.test", today: "2026-12-23", fetchFn });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toContain("/properties/9:batchRunReports");
    const body = JSON.parse(init.body);
    expect(body.requests).toHaveLength(3);
    for (const r of body.requests) {
      expect(r.dateRanges).toEqual([{ startDate: "2026-11-25", endDate: "2026-12-22" }]);
      expect(JSON.stringify(r.dimensionFilter)).toContain(JSON.stringify(hostPattern("bakery.test")).slice(1, -1));
    }
    expect(JSON.stringify(body.requests[1].dimensionFilter)).toContain("Organic Search");
    expect(JSON.stringify(body.requests[2].dimensionFilter)).not.toContain("Organic Search");
    expect(report).toMatchObject({ from: "2026-11-25", to: "2026-12-22", currency: "GBP", sampled: true });
    expect(report.organicPages[0]).toEqual({ name: "/cakes", sessions: 90, engagedSessions: 60, keyEvents: 5, revenue: 0 });
    // Figures Google leaves out read as zero, never as made-up numbers.
    expect(report.organicPages[1]).toEqual({ name: "(not set)", sessions: 3, engagedSessions: 0, keyEvents: 0, revenue: 0 });
  });

  it("handles an empty property and refuses a bad property id before any request", async () => {
    expect(toRows(undefined)).toEqual([]);
    const fetchFn = vi.fn();
    await expect(fetchReport({ token: "t", property: "properties/../x", propertyName: "", domain: "a.test", today: "2026-12-23", fetchFn })).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("explains a refused request without repeating what Google sent back", async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response("token secret leaked", { status: 403 }));
    const err = await fetchReport({ token: "secret", property: "properties/9", propertyName: "", domain: "a.test", today: "2026-12-23", fetchFn }).catch((e) => e);
    expect(err.message).toContain("can't read");
    expect(err.message).not.toContain("secret");
  });

  it("keeps the last good report when a property stops measuring the website", async () => {
    const old = { property: "properties/9", from: "2026-11-01" } as AnalyticsReport;
    const target = { hostname: "bakery.test", state: { googleAnalytics: { property: "properties/9", report: old } } as WorkspaceState };
    await readReport(target, "t", "properties/9", vi.fn().mockResolvedValue(streams("https://other.test")));
    expect(target.state.googleAnalytics).toMatchObject({ ok: false, report: old });
    expect(target.state.googleAnalytics?.message).toContain("no longer has a web stream on bakery.test");
  });

  it("saves a fresh report when the property still matches", async () => {
    const target = { hostname: "bakery.test", state: { googleAnalytics: { choices: [{ property: "properties/9", name: "Bakery", stream: "https://bakery.test" }] } } as WorkspaceState };
    const fetchFn = vi.fn().mockResolvedValueOnce(streams("https://bakery.test")).mockResolvedValueOnce(ok());
    await readReport(target, "t", "properties/9", fetchFn);
    expect(target.state.googleAnalytics).toMatchObject({ ok: true, property: "properties/9", propertyName: "Bakery" });
    expect(target.state.googleAnalytics?.report?.channels[0]).toMatchObject({ name: "Organic Search", sessions: 120 });
  });
});

describe("the Google grant", () => {
  it("never takes Search Console consent as Analytics consent", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ access_token: "x", scope: consoleScope })));
    await expect(exchange({ id: "i", secret: "s", key: randomBytes(32) }, {}, analyticsScope, "Analytics")).rejects.toThrow("read access to Analytics");
  });

  it("binds the stored grant to its own website and product", () => {
    const key = randomBytes(32);
    const stored = seal("refresh", key, JSON.stringify(["w1", "analytics"]));
    expect(open(stored, key, JSON.stringify(["w1", "analytics"]))).toBe("refresh");
    expect(() => open(stored, key, JSON.stringify(["w2", "analytics"]))).toThrow();
    expect(() => open(stored, key, JSON.stringify(["w1", "sc-domain:bakery.test"]))).toThrow();
  });
});
