import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { crawlInFlight, fullCrawlOn, startFullCrawl } from "@/lib/crawler/background";
import { crawlSite } from "@/lib/crawler/site";
import { siteHost, workspaceOrigin } from "@/lib/site";
import { access, saveOntoLatest } from "@/lib/store/workspace";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";

// Up to 25 pages, four at a time, each with its own 12-second limit.
export const maxDuration = 60;

/**
 * Checks the whole website: the home page and up to 24 more pages from its
 * sitemap and links. Saves the result so the analysis reads every page.
 * When Seofonic's own crawler is switched on (TRIGGER_SECRET_KEY), it also
 * asks the background job to read up to 100 pages, with a browser for pages
 * that need JavaScript; that result replaces this one when it's ready.
 */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  if (crawlInFlight(row.state.crawl))
    return NextResponse.json({ error: "A website check is already in progress." }, { status: 409 });
  const limited = await reserve(row.id, "crawl");
  if (limited) return limited;
  const start = workspaceOrigin(row.hostname, row.state.websiteDomain);
  try {
    const { home, ...check } = await crawlSite(start, { budgetMs: 40_000 });
    if (siteHost(home.page.finalUrl) !== row.hostname)
      return NextResponse.json(
        { error: "The home page now redirects to another website, so it couldn’t be checked." },
        { status: 422 },
      );
    let queue = false;
    const conflict = await saveOntoLatest(row, ({ state }) => {
      state.siteCheck = check;
      state.latestAudit = home.report;
      state.tasks = syncAuditTasks(state.tasks ?? [], home.report);
      queue = fullCrawlOn() && !crawlInFlight(state.crawl);
      if (queue) state.crawl = { status: "queued", requestedAt: new Date().toISOString() };
    });
    if (conflict) return conflict;
    if (queue && row.state.crawl) {
      const { requestedAt } = row.state.crawl;
      try {
        await startFullCrawl(row.id, requestedAt);
      } catch {
        console.error("seo.crawl_dispatch_failed", { workspaceId: row.id });
        await saveOntoLatest(row, ({ state }) => {
          if (state.crawl?.requestedAt !== requestedAt) return "A newer website check has started.";
          state.crawl = {
            ...state.crawl,
            status: "failed",
            finishedAt: new Date().toISOString(),
            message: "Seofonic’s crawler couldn’t be started just now. The quick check above still counts.",
          };
        });
      }
    }
    return NextResponse.json(
      { siteCheck: check, latestAudit: home.report, crawl: row.state.crawl ?? null },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    console.error("seo.quick_check_failed", { workspaceId: row.id });
    return NextResponse.json(
      { error: e instanceof Error ? `The home page couldn’t be read: ${e.message}` : "The home page couldn’t be read." },
      { status: 422 },
    );
  }
}
