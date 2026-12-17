/**
 * App side of Seofonic's own crawler. The crawl itself runs as a Trigger.dev
 * background job (src/trigger/crawl-site.ts), because a browser can't run
 * inside a Vercel function. Until TRIGGER_SECRET_KEY is set, this stays off
 * and the 25-page quick check is all that runs.
 */
import { tasks } from "@trigger.dev/sdk";
import type { crawlSiteTask } from "@/trigger/crawl-site";

export { crawlInFlight } from "./lifecycle";

export function fullCrawlOn(env: Record<string, string | undefined> = process.env) {
  return Boolean(env.TRIGGER_SECRET_KEY?.trim());
}

/** Asks the background job to crawl one workspace's site. */
export async function startFullCrawl(workspaceId: string, requestedAt: string) {
  const handle = await tasks.trigger<typeof crawlSiteTask>(
    "crawl-site",
    { workspaceId, requestedAt },
    { idempotencyKey: `crawl-${workspaceId}-${requestedAt}`, tags: [`workspace_${workspaceId}`] },
  );
  console.info("Background crawl submitted", { runId: handle.id, requestedAt });
  return handle;
}
