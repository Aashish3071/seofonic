/**
 * App side of Seofonic's own crawler. The crawl itself runs as a Trigger.dev
 * background job (src/trigger/crawl-site.ts), because a browser can't run
 * inside a Vercel function. Until TRIGGER_SECRET_KEY is set, this stays off
 * and the 25-page quick check is all that runs.
 */
import { tasks } from "@trigger.dev/sdk";
import type { CrawlRun } from "@/lib/types";
import type { crawlSiteTask } from "@/trigger/crawl-site";

const STALE_MS = 30 * 60 * 1000;

export function fullCrawlOn(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.TRIGGER_SECRET_KEY?.trim());
}

/** True while a crawl was asked for or started less than 30 minutes ago. */
export function crawlInFlight(crawl: CrawlRun | undefined, now = Date.now()) {
  if (!crawl || (crawl.status !== "queued" && crawl.status !== "running")) return false;
  const since = Date.parse(crawl.startedAt ?? crawl.requestedAt);
  return Number.isFinite(since) && now - since < STALE_MS;
}

/** Asks the background job to crawl one workspace's site. */
export async function startFullCrawl(workspaceId: string, requestedAt: string) {
  return tasks.trigger<typeof crawlSiteTask>(
    "crawl-site",
    { workspaceId },
    { idempotencyKey: `crawl-${workspaceId}-${requestedAt}`, tags: [`workspace_${workspaceId}`] },
  );
}
