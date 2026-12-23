/**
 * Seofonic's own crawler (Crawlee), run against a small website served on
 * this machine. The browser part runs only when CHROMIUM_PATH points at a
 * Chromium build, as the browser regression test in PHASE1.md does.
 */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deepCrawl, type DeepCrawlOptions } from "@/lib/crawler/deep";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");
const page = (title: string, body: string) =>
  `<!doctype html><html><head><title>${title} page for the crawler test site</title><meta name="viewport" content="width=device-width"></head><body>${body}</body></html>`;
const shell = (title: string, script: string) =>
  page(title, `<div id="root"></div><script>document.getElementById("root").innerHTML = ${JSON.stringify(script)};</script>`);

let base = "";
const routes: Record<string, { type: string; body: () => string }> = {
  "/": { type: "text/html", body: () => shell("Home", `<h1>Home</h1><p>${words(120)}</p><a href="/app-only">App</a>`) },
  "/robots.txt": { type: "text/plain", body: () => `User-agent: *\nDisallow: /private\nSitemap: ${base}/sitemap.xml\n` },
  "/sitemap.xml": {
    type: "application/xml",
    body: () =>
      `<urlset>${["/about", "/private/x", "/blog/a", "/js-page", "/file.pdf"].map((p) => `<url><loc>${base}${p}</loc></url>`).join("")}</urlset>`,
  },
  "/about": { type: "text/html", body: () => page("About", `<h1>About</h1><p>${words(120)}</p><a href="/deep/one">Deep</a>`) },
  "/blog/a": { type: "text/html", body: () => page("Blog A", `<h1>Blog A</h1><p>${words(120)}</p>`) },
  "/deep/one": { type: "text/html", body: () => page("Deep", `<h1>Deep</h1><p>${words(120)}</p>`) },
  "/app-only": { type: "text/html", body: () => page("App only", `<h1>Only linked from JavaScript</h1><p>${words(120)}</p>`) },
  "/js-page": { type: "text/html", body: () => shell("JS", `<h1>Rendered</h1><p>${words(150)}</p><a href="/js-child">Child</a>`) },
  "/js-child": { type: "text/html", body: () => page("JS child", `<h1>Child</h1><p>${words(120)}</p>`) },
};
const server = http.createServer((req, res) => {
  const r = routes[(req.url ?? "/").split("?")[0]];
  if (!r) {
    res.writeHead(404, { "content-type": "text/html" });
    return res.end(page("Not found", "<h1>Missing</h1>"));
  }
  res.writeHead(200, { "content-type": r.type });
  res.end(r.body());
});

beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((done) => server.close(() => done())));

// This test site lives on 127.0.0.1, which the real guard rightly refuses.
const local: Partial<DeepCrawlOptions> = {
  guard: { navigation: async () => undefined, resource: () => true },
  fetchers: {
    fetchHtml: async (url) => {
      const started = Date.now();
      const res = await fetch(url);
      if (!(res.headers.get("content-type") ?? "").includes("text/html")) throw new Error("Expected HTML document.");
      return { finalUrl: res.url, html: await res.text(), statusCode: res.status, loadTimeMs: Date.now() - started, robotsHeader: "" };
    },
    fetchText: async (url) => {
      const res = await fetch(url);
      return { statusCode: res.status, contentType: res.headers.get("content-type") ?? "", text: await res.text() };
    },
    fieldData: async () => ({ status: "not_configured" }),
  },
};
const paths = (urls: string[]) => urls.map((u) => new URL(u).pathname).sort();

describe("Seofonic's own crawler: plain HTTP", () => {
  it("reads the sitemap and the links it finds, and skips what robots.txt closes", async () => {
    const check = await deepCrawl(base + "/", { ...local, render: false });
    expect(check.mode).toBe("full");
    expect(check.limit).toBe(100);
    expect(check.sitemap).toBe(base + "/sitemap.xml");
    // /deep/one is only linked from /about, so it was found by following links.
    expect(paths(check.pages.map((p) => p.url))).toEqual(["/", "/about", "/blog/a", "/deep/one", "/js-page"]);
    expect(check.skipped).toEqual([{ url: base + "/private/x", reason: expect.stringContaining("robots.txt") }]);
    // Two pages are empty until JavaScript runs, and no browser was used.
    expect(check.rendered).toBe(0);
    expect(check.renderNote).toContain("without a browser");
    expect(check.pages.find((p) => p.url.endsWith("/js-page"))?.checks.find((c) => c.id === "chk-ai-nojs")?.status).toBe("fail");
    // Every page found was read, so the checks across pages ran, and the link lists weren't kept.
    expect(check.complete).toBe(true);
    expect(check.crossPage?.map((c) => c.id)).toContain("xp-broken-links");
    expect(check.pages.every((p) => p.linkFacts && p.linkFacts.links === undefined)).toBe(true);
  });

  it("stops at the page limit but still counts the pages it found", async () => {
    const check = await deepCrawl(base + "/", { ...local, render: false, limit: 3 });
    expect(check.pages).toHaveLength(3);
    // Shallowest first: the two top-level sitemap pages after the home page.
    expect(paths(check.pages.map((p) => p.url))).toEqual(["/", "/about", "/js-page"]);
    expect(check.found).toBeGreaterThan(3);
    // Pages were left out, so "no page links here" can't be said.
    expect(check.complete).toBe(false);
    expect(check.crossPage?.find((c) => c.id === "xp-orphans")?.status).toBe("unknown");
  });
});

describe.skipIf(!process.env.CHROMIUM_PATH)("Seofonic's own crawler: pages that need JavaScript", () => {
  it("reads them in a browser, follows links JavaScript adds, and keeps the no-JavaScript check honest", async () => {
    const check = await deepCrawl(base + "/", {
      ...local,
      browser: { executablePath: process.env.CHROMIUM_PATH, args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] },
    });
    expect(check.renderNote).toBeUndefined();
    expect(paths(check.pages.map((p) => p.url))).toEqual(["/", "/about", "/app-only", "/blog/a", "/deep/one", "/js-child", "/js-page"]);
    expect(check.rendered).toBeGreaterThanOrEqual(2);

    const js = check.pages.find((p) => p.url.endsWith("/js-page"))!;
    expect(js.rendered).toBe(true);
    // Google sees the rendered heading and words...
    expect(js.checks.find((c) => c.id === "chk-h1")?.status).toBe("pass");
    expect(js.pageSummary.wordCount).toBeGreaterThanOrEqual(150);
    // ...but AI crawlers that don't run JavaScript still see an empty page.
    const noJs = js.checks.find((c) => c.id === "chk-ai-nojs")!;
    expect(noJs.status).toBe("fail");
    expect(noJs.evidence).toContain("with a browser");
    expect(js.signals?.readableWithoutJs).toBe(false);

    const home = check.pages[0];
    expect(home.rendered).toBe(true);
    expect(check.home.report.rendered).toBe(true);
  }, 90_000);
});
