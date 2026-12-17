import type { CrawlRun } from "../types";

const DEADLINE_MS = 30 * 60 * 1000;

/** A running worker has its own deadline, independent of time spent waiting. */
export function crawlInFlight(crawl?: CrawlRun, now = Date.now()) {
  if (!crawl || (crawl.status !== "queued" && crawl.status !== "running")) return false;
  const since = Date.parse(crawl.startedAt ?? crawl.requestedAt);
  return Number.isFinite(since) && now - since < DEADLINE_MS;
}

/** Derive the state even when no worker ever picked up the request. */
export function visibleCrawl(crawl?: CrawlRun, now = Date.now()): CrawlRun | undefined {
  if (!crawl || (crawl.status !== "queued" && crawl.status !== "running") || crawlInFlight(crawl, now))
    return crawl;
  return {
    ...crawl,
    status: "failed",
    message: crawl.status === "queued"
      ? "The background check didn’t start within 30 minutes. Your last report is still available."
      : "The background check timed out. Your last report is still available.",
  };
}

/** Both the worker and each revision retry must still belong to this request. */
export function currentRequest(crawl: CrawlRun | undefined, requestedAt: string, now = Date.now()) {
  return crawl?.requestedAt === requestedAt && crawlInFlight(crawl, now);
}
