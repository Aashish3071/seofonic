/**
 * Whole-site check. Starts at the home page, finds more pages from the
 * site's sitemap and the home page's own links, and checks up to `limit`
 * of them with the same one-page audit. Pages that robots.txt closes to
 * crawlers are skipped, never fetched.
 *
 * Real-visitor speed comes from Google for the whole site, so it is read
 * once, on the home page. The other pages say so instead of repeating it.
 */
import * as cheerio from "cheerio";
import type { AuditReport, SiteCheck } from "@/lib/types";
import { siteHost } from "@/lib/site";
import { parseRobotsTxt, robotsAllows, type FetchedTextFile } from "./ai-readiness";
import { analyzeHtmlForAudit, auditUrl, safeFetchHtml, safeFetchText } from "./audit";
import { keepRedirects, withCrossPage } from "./crossPage";

export const SITE_PAGE_LIMIT = 25;
const CONCURRENCY = 4;
const MAX_SITEMAPS = 4;
export const SKIP_EXTENSIONS =
  /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|css|js|mjs|json|xml|txt|zip|gz|rar|mp3|mp4|mov|webm|woff2?|ttf|eot|docx?|xlsx?|pptx?|csv)$/i;
const SPEED_ON_HOME =
  "Not checked on this page: Google’s real-visitor speed is read once for the whole site, on the home page.";

export interface SiteFetchers {
  auditHome: typeof auditUrl;
  fetchHtml: typeof safeFetchHtml;
  fetchText: typeof safeFetchText;
}
const DEFAULT_FETCHERS: SiteFetchers = { auditHome: auditUrl, fetchHtml: safeFetchHtml, fetchText: safeFetchText };

/** The addresses in a sitemap or sitemap index: <loc> values, decoded. */
export function readSitemap(xml: string): { pages: string[]; sitemaps: string[] } {
  const locs = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]]+?)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) =>
    m[1].replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"),
  );
  return /<sitemapindex/i.test(xml) ? { pages: [], sitemaps: locs } : { pages: locs, sitemaps: [] };
}

/** Sitemap addresses named in robots.txt. */
export function sitemapsInRobots(text: string): string[] {
  return [...text.matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]);
}

/** Same-site links on a page, as absolute addresses without fragments. */
export function internalLinks(html: string, base: string): string[] {
  const $ = cheerio.load(html);
  const host = siteHost(base);
  const out: string[] = [];
  $("a[href]").each((_, el) => {
    const href = ($(el).attr("href") ?? "").trim();
    if (!href || /^(#|mailto:|tel:|javascript:)/i.test(href)) return;
    try {
      const u = new URL(href, base);
      if (/^https?:$/.test(u.protocol) && siteHost(u.href) === host) out.push(u.href);
    } catch {
      // ignore malformed links
    }
  });
  return out;
}

/** The address a page is known by: no fragment, no trailing slash except the root. */
export function normalise(url: string): string | null {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = "";
    if (u.pathname.length > 1 && u.pathname.endsWith("/")) u.pathname = u.pathname.slice(0, -1);
    return u.href;
  } catch {
    return null;
  }
}

const depth = (url: string) => new URL(url).pathname.split("/").filter(Boolean).length;

/**
 * Chooses which pages to check: same site, real pages (no files, no query
 * strings), shallowest first so the main sections come before deep posts,
 * keeping the order they were found in within each depth.
 */
export function choosePages(home: string, candidates: string[], limit: number): string[] {
  const host = siteHost(home);
  // www.example.com/about and example.com/about are one page.
  const key = (url: string) => new URL(url).pathname;
  const homeUrl = normalise(home);
  const seen = new Set<string>(homeUrl ? [key(homeUrl)] : []);
  const picked: { url: string; depth: number; order: number }[] = [];
  candidates.forEach((raw, order) => {
    const url = normalise(raw);
    if (!url) return;
    const u = new URL(url);
    if (siteHost(url) !== host || u.search || SKIP_EXTENSIONS.test(u.pathname) || seen.has(key(url))) return;
    seen.add(key(url));
    picked.push({ url, depth: depth(url), order });
  });
  picked.sort((a, b) => a.depth - b.depth || a.order - b.order);
  return picked.slice(0, Math.max(0, limit)).map((p) => p.url);
}

/** Page addresses from the site's sitemaps, following sitemap indexes. */
export async function sitemapPages(
  origin: string,
  robots: FetchedTextFile,
  fetchText: SiteFetchers["fetchText"],
  { maxFiles = MAX_SITEMAPS, maxPages = 500 }: { maxFiles?: number; maxPages?: number } = {},
) {
  const named = robots && robots.statusCode === 200 ? sitemapsInRobots(robots.text) : [];
  const queue = named.length ? named : [origin + "/sitemap.xml", origin + "/sitemap_index.xml"];
  const pages: string[] = [];
  let used: string | null = null;
  for (let i = 0; i < queue.length && i < maxFiles; i += 1) {
    if (/\.gz$/i.test(queue[i])) continue;
    const file = await fetchText(queue[i]);
    if (!file || file.statusCode !== 200 || !/<(urlset|sitemapindex)/i.test(file.text)) continue;
    used ??= queue[i];
    const read = readSitemap(file.text);
    pages.push(...read.pages);
    queue.push(...read.sitemaps);
    if (pages.length >= maxPages) break;
  }
  return { pages, used };
}

async function inBatches<T, R>(items: T[], size: number, deadline: number, work: (item: T) => Promise<R>) {
  const results: (R | undefined)[] = new Array(items.length);
  let next = 0;
  async function lane() {
    while (next < items.length && Date.now() < deadline) {
      const i = next++;
      results[i] = await work(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, lane));
  return results;
}

export interface CrawlOptions {
  limit?: number;
  /** Stop starting new pages after this many milliseconds. */
  budgetMs?: number;
  fetchers?: Partial<SiteFetchers>;
}

/** Checks the home page and up to limit - 1 more pages of the same site. */
export async function crawlSite(homeUrl: string, opts: CrawlOptions = {}): Promise<SiteCheck & { home: Awaited<ReturnType<typeof auditUrl>> }> {
  const f = { ...DEFAULT_FETCHERS, ...opts.fetchers };
  const limit = opts.limit ?? SITE_PAGE_LIMIT;
  const deadline = Date.now() + (opts.budgetMs ?? 40_000);
  const home = await f.auditHome(homeUrl);
  const origin = new URL(home.page.finalUrl).origin;
  const [robots, llms] = await Promise.all([f.fetchText(origin + "/robots.txt"), f.fetchText(origin + "/llms.txt")]);
  const groups = robots && robots.statusCode === 200 ? parseRobotsTxt(robots.text) : [];

  const sitemap = await sitemapPages(origin, robots, f.fetchText);
  const linked = internalLinks(home.page.html, home.page.finalUrl);
  const all = choosePages(home.page.finalUrl, [...sitemap.pages, ...linked], 1000);
  const skipped: SiteCheck["skipped"] = [];
  const allowed = all.filter((url) => {
    const ok = robotsAllows(groups, "seofonicbot", new URL(url).pathname);
    if (!ok) skipped.push({ url, reason: "robots.txt asks crawlers not to read this page." });
    return ok;
  });
  const chosen = allowed.slice(0, limit - 1);

  const results = await inBatches(chosen, CONCURRENCY, deadline, async (url) => {
    try {
      const page = await f.fetchHtml(url);
      if (siteHost(page.finalUrl) !== siteHost(origin))
        return { url, error: "It redirects to another website." };
      const { report } = analyzeHtmlForAudit({ url: page.finalUrl, ...page, robotsTxt: robots, llmsTxt: llms });
      report.checks = report.checks.map((c) => (c.id === "chk-cwv" ? { ...c, evidence: SPEED_ON_HOME } : c));
      return { url, report };
    } catch (e) {
      return { url, error: e instanceof Error ? e.message : "The page couldn’t be read." };
    }
  });

  const pages: AuditReport[] = [home.report];
  const keys = new Set([normalise(home.report.url)]);
  const redirects: { from: string; to: string }[] = [];
  results.forEach((r, i) => {
    if (r && "report" in r && r.report) redirects.push({ from: chosen[i], to: normalise(r.report.url) ?? r.report.url });
    if (!r) skipped.push({ url: chosen[i], reason: "Not reached in the time one check allows. It is next in line for the following check." });
    else if ("error" in r) skipped.push({ url: r.url, reason: r.error! });
    else if (!keys.has(normalise(r.report!.url))) {
      keys.add(normalise(r.report!.url));
      pages.push({ ...r.report!, id: r.report!.id + "-" + pages.length });
    }
  });

  return withCrossPage({
    home,
    checkedAt: new Date().toISOString(),
    startUrl: home.page.finalUrl,
    sitemap: sitemap.used,
    found: all.length + 1,
    limit,
    pages,
    skipped,
    mode: "quick" as const,
    // Every page found was read: none over the limit, none out of time.
    complete: allowed.length <= chosen.length && results.every(Boolean),
    redirects: keepRedirects(redirects),
  });
}
