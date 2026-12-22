/**
 * Reads a competitor's public pages with the same whole-site check this
 * website gets, limited to COMPETITOR_PAGE_LIMIT pages. Pages robots.txt
 * closes to crawlers are never fetched, the home page included. Google's
 * real-visitor speed isn't looked up for a competitor.
 */
import { analyzeHtmlForAudit, safeFetchHtml, safeFetchText } from "@/lib/crawler/audit";
import { parseRobotsTxt, robotsAllows } from "@/lib/crawler/ai-readiness";
import { crawlSite, type SiteFetchers } from "@/lib/crawler/site";
import { sameSite } from "@/lib/engine/text";
import type { AuditReport } from "@/lib/types";
import { COMPETITOR_PAGE_LIMIT } from "./compare";

export class CompetitorReadError extends Error {}

/** The home page check without the speed lookup, and only when robots.txt allows it. */
export function homeWithoutSpeed(fetchHtml = safeFetchHtml, fetchText = safeFetchText): SiteFetchers["auditHome"] {
  return async (url: string) => {
    const origin = new URL(url).origin;
    const firstRobots = await fetchText(origin + "/robots.txt");
    if (firstRobots?.statusCode === 200 && !robotsAllows(parseRobotsTxt(firstRobots.text), "seofonicbot", new URL(url).pathname))
      throw new CompetitorReadError("Their robots.txt asks crawlers not to read the site, so Seofonic didn’t read it.");
    const page = await fetchHtml(url);
    const finalOrigin = new URL(page.finalUrl).origin;
    const robotsTxt = finalOrigin === origin ? firstRobots : await fetchText(finalOrigin + "/robots.txt");
    const llmsTxt = await fetchText(finalOrigin + "/llms.txt");
    return { page, ...analyzeHtmlForAudit({ url: page.finalUrl, ...page, robotsTxt, llmsTxt }) };
  };
}

export async function readCompetitor(
  domain: string,
  opts: { budgetMs?: number; fetchers?: Partial<SiteFetchers> } = {},
): Promise<{ startUrl: string; pages: AuditReport[]; found: number; skipped: number }> {
  const fetchers = {
    auditHome: homeWithoutSpeed(opts.fetchers?.fetchHtml, opts.fetchers?.fetchText),
    ...opts.fetchers,
  };
  const { home, pages, found, skipped } = await crawlSite("https://" + domain + "/", {
    limit: COMPETITOR_PAGE_LIMIT,
    budgetMs: opts.budgetMs ?? 30_000,
    fetchers,
  });
  if (!sameSite(home.page.finalUrl, domain))
    throw new CompetitorReadError("Their home page redirects to another website, so it wasn’t compared.");
  if (home.page.statusCode >= 400)
    throw new CompetitorReadError(`Their home page answered with an error (HTTP ${home.page.statusCode}).`);
  return { startUrl: home.page.finalUrl, pages, found, skipped: skipped.length };
}
