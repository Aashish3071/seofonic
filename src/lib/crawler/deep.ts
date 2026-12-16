/**
 * Seofonic's own crawler, built on Crawlee. It reads up to 100 pages of a
 * website, the way the PRD's crawler asks:
 *
 * 1. The home page, robots.txt, llms.txt and the sitemaps.
 * 2. Every page from the sitemap and from links on the pages it reads,
 *    shallowest first, over plain HTTP. Pages that robots.txt closes to
 *    SeofonicBot are listed as skipped and never fetched.
 * 3. Pages whose HTML is empty until JavaScript runs are read again in a
 *    real browser (Playwright), and links that only exist after JavaScript
 *    runs are followed too. The "readable without JavaScript" check still
 *    reads the raw HTML, because AI crawlers don't run JavaScript.
 *
 * It runs as a background job (see src/trigger/crawl-site.ts), because a
 * browser and 100 pages don't fit in a web request. Nothing here imports
 * Next.js, so the same code runs in the job, in tests and from a script.
 */
import { randomUUID } from "node:crypto";
import net from "node:net";
import {
  BasicCrawler,
  Configuration,
  LogLevel,
  MemoryStorageBackend,
  PlaywrightCrawler,
  RequestQueue,
  log,
  serviceLocator,
} from "crawlee";
import type { AuditReport, SiteCheck } from "@/lib/types";
import { siteHost } from "@/lib/site";
import { parseRobotsTxt, robotsAllows } from "./ai-readiness";
import { analyzeHtmlForAudit, safeFetchHtml, safeFetchText } from "./audit";
import { fetchFieldData, type FieldDataResult } from "./fieldData";
import { SKIP_EXTENSIONS, choosePages, internalLinks, normalise, sitemapPages } from "./site";
import { isPrivateOrReservedIp, validatePublicCrawlUrl } from "./ssrf";

/** The most pages one full crawl reads, home page included (PRD FR-003). */
export const FULL_CRAWL_PAGE_LIMIT = 100;
const HTTP_CONCURRENCY = 4;
const BROWSER_CONCURRENCY = 2;
const SPEED_ON_HOME =
  "Not checked on this page: Google’s real-visitor speed is read once for the whole site, on the home page.";
const NOT_REACHED = "Not reached in the time one crawl allows. It is next in line for the following crawl.";
// The browser says plainly that it is Seofonic, like the HTTP fetches do.
const BROWSER_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 SeofonicBot/1.0 (+https://www.seofonic.com/website-health)";

type RawPage = Awaited<ReturnType<typeof safeFetchHtml>>;

export interface DeepFetchers {
  fetchHtml: (url: string) => Promise<RawPage>;
  fetchText: typeof safeFetchText;
  fieldData: (url: string) => Promise<FieldDataResult>;
}

/** Stops the browser from reaching addresses on private networks. */
export interface BrowserGuard {
  /** Throws when the browser mustn't open this page. */
  navigation: (url: string) => Promise<unknown>;
  /** False when the browser mustn't load this resource. */
  resource: (url: string) => boolean;
}

export interface DeepCrawlOptions {
  limit?: number;
  /** Stop starting new pages after this many milliseconds. */
  budgetMs?: number;
  /** Read pages that need JavaScript in a browser. On by default. */
  render?: boolean;
  /** Where Chromium is, when it isn't Playwright's own download. */
  browser?: { executablePath?: string; args?: string[] };
  fetchers?: Partial<DeepFetchers>;
  guard?: BrowserGuard;
}

export type DeepCrawlResult = SiteCheck & {
  home: { page: RawPage; report: AuditReport; extractedProfile: ReturnType<typeof analyzeHtmlForAudit>["extractedProfile"] };
};

/** The public-internet-only guard used outside tests. */
export const PUBLIC_ONLY: BrowserGuard = {
  navigation: (url) => validatePublicCrawlUrl(url),
  resource: (url) => {
    try {
      const u = new URL(url);
      if (u.protocol === "data:" || u.protocol === "blob:") return true;
      if (u.protocol !== "http:" && u.protocol !== "https:") return false;
      const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
      if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
      return !(net.isIP(host) && isPrivateOrReservedIp(host));
    } catch {
      return false;
    }
  },
};

const pathKey = (url: string) => new URL(url).pathname;
const depthOf = (url: string) => new URL(url).pathname.split("/").filter(Boolean).length;

// Everything stays in memory: a crawl writes nothing to disk.
const CONFIG = new Configuration({ persistStorage: false, purgeOnStart: false });

function setUp() {
  // Crawlee logs every request; the job's own log is enough.
  log.setLevel(LogLevel.WARNING);
  try {
    serviceLocator.setConfiguration(CONFIG);
  } catch {
    // Already set by an earlier crawl in this process.
  }
}

/** Checks the home page and up to limit - 1 more pages, reading JavaScript pages in a browser. */
export async function deepCrawl(homeUrl: string, opts: DeepCrawlOptions = {}): Promise<DeepCrawlResult> {
  setUp();
  const f: DeepFetchers = { fetchHtml: safeFetchHtml, fetchText: safeFetchText, fieldData: fetchFieldData, ...opts.fetchers };
  const guard = opts.guard ?? PUBLIC_ONLY;
  const limit = Math.max(1, opts.limit ?? FULL_CRAWL_PAGE_LIMIT);
  const deadline = Date.now() + (opts.budgetMs ?? 12 * 60_000);
  const render = opts.render ?? true;

  // 1. Home page and site files.
  const homePage = await f.fetchHtml(homeUrl);
  const finalHome = homePage.finalUrl;
  const host = siteHost(finalHome);
  const origin = new URL(finalHome).origin;
  const [robots, llms, fieldData] = await Promise.all([
    f.fetchText(origin + "/robots.txt"),
    f.fetchText(origin + "/llms.txt"),
    f.fieldData(finalHome),
  ]);
  const groups = robots && robots.statusCode === 200 ? parseRobotsTxt(robots.text) : [];
  const audit = (url: string, page: RawPage, renderedHtml?: string, field?: FieldDataResult) =>
    analyzeHtmlForAudit({
      url,
      html: renderedHtml ?? page.html,
      statusCode: page.statusCode,
      loadTimeMs: page.loadTimeMs,
      robotsHeader: page.robotsHeader,
      robotsTxt: robots,
      llmsTxt: llms,
      fieldData: field,
      ...(renderedHtml !== undefined ? { rawHtml: page.html } : {}),
    });
  let home = { page: homePage, ...audit(finalHome, homePage, undefined, fieldData) };

  // Every page Seofonic knows of, by path (www and bare domain are one site).
  const seen = new Set<string>([pathKey(normalise(finalHome) ?? finalHome)]);
  const skipped: SiteCheck["skipped"] = [];
  type Read = { url: string; order: number; raw: RawPage; report: AuditReport; needsJs: boolean };
  const read = new Map<string, Read>(); // by path
  let order = 0;
  let accepted = 0; // pages handed to a crawler, home page excluded

  /** A new page worth reading: same site, a real page, not seen, allowed by robots.txt. */
  function accept(raw: string): string | null {
    const url = normalise(raw);
    if (!url) return null;
    const u = new URL(url);
    if (siteHost(url) !== host || u.search || SKIP_EXTENSIONS.test(u.pathname) || seen.has(pathKey(url))) return null;
    seen.add(pathKey(url));
    if (!robotsAllows(groups, "seofonicbot", u.pathname)) {
      skipped.push({ url, reason: "robots.txt asks crawlers not to read this page." });
      return null;
    }
    if (accepted >= limit - 1) return null; // found, but over the page limit
    accepted += 1;
    return url;
  }

  // 2. Sitemap and home page links, shallowest first.
  const sitemap = await sitemapPages(origin, robots, f.fetchText, { maxFiles: 10, maxPages: 5000 });
  const seeds = choosePages(finalHome, [...sitemap.pages, ...internalLinks(homePage.html, finalHome)], 5000)
    .map(accept)
    .filter((u): u is string => !!u);

  const config = CONFIG;
  const storageBackend = new MemoryStorageBackend();
  const openQueue = () => RequestQueue.open("crawl-" + randomUUID(), { configuration: config, storageBackend });

  const httpQueue = await openQueue();
  if (seeds.length) await httpQueue.addRequests(seeds.map((url) => ({ url, userData: { depth: depthOf(url) } })));
  const http = new BasicCrawler({
    configuration: config,
    storageBackend,
    requestManager: httpQueue,
    maxConcurrency: HTTP_CONCURRENCY,
    maxRequestRetries: 1,
    requestHandlerTimeoutSecs: 30,
    async requestHandler({ request }) {
      if (Date.now() > deadline) {
        skipped.push({ url: request.url, reason: NOT_REACHED });
        return;
      }
      const page = await f.fetchHtml(request.url);
      if (siteHost(page.finalUrl) !== host) {
        skipped.push({ url: request.url, reason: "It redirects to another website." });
        return;
      }
      const key = pathKey(normalise(page.finalUrl) ?? page.finalUrl);
      if (read.has(key) || key === pathKey(normalise(finalHome) ?? finalHome)) return; // a redirect to a page already read
      const { report } = audit(page.finalUrl, page);
      read.set(key, { url: page.finalUrl, order: order++, raw: page, report, needsJs: report.signals?.readableWithoutJs === false });
      const next = internalLinks(page.html, page.finalUrl).map(accept).filter((u): u is string => !!u);
      if (next.length) await httpQueue.addRequests(next.map((url) => ({ url })));
    },
    async failedRequestHandler({ request }, error) {
      skipped.push({ url: request.url, reason: readable(error) });
    },
  });
  await http.run();

  // 3. Pages that need JavaScript, read again in a browser.
  let rendered = 0;
  let renderNote: string | undefined;
  const homeNeedsJs = home.report.signals?.readableWithoutJs === false;
  const toRender = [...read.values()].filter((r) => r.needsJs).map((r) => r.url);
  if (homeNeedsJs) toRender.unshift(finalHome);

  if (toRender.length && !render) {
    renderNote = "Pages that need JavaScript were read without a browser, so their checks show the HTML before JavaScript runs.";
  } else if (toRender.length && Date.now() > deadline) {
    renderNote = "The crawl ran out of time before it could open pages that need JavaScript in a browser.";
  } else if (toRender.length) {
    const browserQueue = await openQueue();
    await browserQueue.addRequests(toRender.map((url) => ({ url, userData: { known: true } })));
    const browser = new PlaywrightCrawler({
      configuration: config,
      storageBackend,
      requestManager: browserQueue,
      maxConcurrency: BROWSER_CONCURRENCY,
      maxRequestRetries: 1,
      navigationTimeoutSecs: 30,
      requestHandlerTimeoutSecs: 60,
      headless: true,
      // A set user agent also turns off Crawlee's made-up browser
      // fingerprints, so the site sees an honest SeofonicBot.
      launchContext: {
        userAgent: BROWSER_UA,
        launchOptions: {
          ...(opts.browser?.executablePath ? { executablePath: opts.browser.executablePath } : {}),
          ...(opts.browser?.args ? { args: opts.browser.args } : {}),
        },
      },
      preNavigationHooks: [
        async ({ page, request }) => {
          await guard.navigation(request.url);
          await page.route("**/*", async (route) => {
            const req = route.request();
            if (!guard.resource(req.url())) return route.abort();
            if (["image", "media", "font"].includes(req.resourceType())) return route.abort();
            if (req.isNavigationRequest() && req.frame() === page.mainFrame()) {
              try {
                await guard.navigation(req.url());
              } catch {
                return route.abort();
              }
            }
            return route.continue();
          });
        },
      ],
      async requestHandler({ page, request }) {
        if (Date.now() > deadline) {
          if (!request.userData.known) skipped.push({ url: request.url, reason: NOT_REACHED });
          return;
        }
        await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
        const finalUrl = page.url();
        if (siteHost(finalUrl) !== host) {
          if (!request.userData.known) skipped.push({ url: request.url, reason: "It redirects to another website." });
          return;
        }
        const html = await page.content();
        const isHome = pathKey(normalise(finalUrl) ?? finalUrl) === pathKey(normalise(finalHome) ?? finalHome);
        if (isHome) {
          home = { page: homePage, ...audit(finalHome, homePage, html, fieldData) };
        } else {
          const key = pathKey(normalise(finalUrl) ?? finalUrl);
          const known = read.get(key);
          // A page only links found after JavaScript ran lead to: read its raw HTML too.
          const raw = known?.raw ?? (await f.fetchHtml(request.url));
          const { report } = audit(finalUrl, raw, html);
          read.set(key, { url: finalUrl, order: known?.order ?? order++, raw, report, needsJs: true });
        }
        rendered += 1;
        const next = internalLinks(html, finalUrl).map(accept).filter((u): u is string => !!u);
        if (next.length) await browserQueue.addRequests(next.map((url) => ({ url })));
      },
      async failedRequestHandler({ request }, error) {
        // A page already read over HTTP keeps that result.
        if (!request.userData.known) skipped.push({ url: request.url, reason: readable(error) });
      },
    });
    try {
      await browser.run();
    } catch (e) {
      renderNote = `The browser couldn’t start (${readable(e)}), so pages that need JavaScript were read without it.`;
    }
    if (!renderNote && rendered < toRender.length && Date.now() > deadline)
      renderNote = "The crawl ran out of time before every page that needs JavaScript was opened in a browser.";
  }

  // 4. The result, in the same shape as the quick check.
  const pages: AuditReport[] = [home.report];
  [...read.values()]
    .sort((a, b) => depthOf(a.url) - depthOf(b.url) || a.order - b.order)
    .forEach((r) => {
      const report = {
        ...r.report,
        checks: r.report.checks.map((c) => (c.id === "chk-cwv" ? { ...c, evidence: SPEED_ON_HOME } : c)),
      };
      pages.push({ ...report, id: report.id + "-" + pages.length });
    });

  return {
    home: { ...home, page: homePage },
    checkedAt: new Date().toISOString(),
    startUrl: finalHome,
    sitemap: sitemap.used,
    found: seen.size,
    limit,
    pages,
    skipped: dedupeSkipped(skipped),
    mode: "full",
    rendered,
    ...(renderNote ? { renderNote } : {}),
  };
}

function dedupeSkipped(list: SiteCheck["skipped"]) {
  const out = new Map<string, SiteCheck["skipped"][number]>();
  for (const s of list) if (!out.has(s.url)) out.set(s.url, s);
  return [...out.values()];
}

function readable(e: unknown) {
  const message = e instanceof Error ? e.message : String(e ?? "");
  // Crawlee wraps errors with a stack-like prefix; keep the first line.
  return message.split("\n")[0].slice(0, 200) || "The page couldn’t be read.";
}
