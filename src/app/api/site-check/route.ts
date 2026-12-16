import { NextResponse } from "next/server";
import { crawlSite } from "@/lib/crawler/site";
import { siteHost } from "@/lib/site";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";

// Up to 25 pages, four at a time, each with its own 12-second limit.
export const maxDuration = 60;

/**
 * Checks the whole website: the home page and up to 24 more pages from its
 * sitemap and links. Saves the result so the analysis reads every page.
 */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const start = row.state.websiteDomain || "https://" + row.hostname;
  try {
    const { home, ...check } = await crawlSite(start, { budgetMs: 40_000 });
    if (siteHost(home.page.finalUrl) !== row.hostname)
      return NextResponse.json(
        { error: "The home page now redirects to another website, so it couldn’t be checked." },
        { status: 422 },
      );
    row.state.siteCheck = check;
    row.state.latestAudit = home.report;
    row.state.tasks = syncAuditTasks(row.state.tasks ?? [], home.report);
    const conflict = await saveWorkspaceState(row);
    if (conflict) return conflict;
    return NextResponse.json(
      { siteCheck: check, latestAudit: home.report },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? `The home page couldn’t be read: ${e.message}` : "The home page couldn’t be read." },
      { status: 422 },
    );
  }
}
