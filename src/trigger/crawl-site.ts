import { monitorWorker } from "@/lib/crawler/resources";
import { AbortTaskRunError, logger, task } from "@trigger.dev/sdk";
import { runFullCheck } from "@/lib/crawler/fullCheck";
import { adminClient } from "@/lib/store/admin";

/**
 * Seofonic's own crawler as a background job: reads up to 100 pages of one
 * workspace's site (a browser for pages that need JavaScript), saves the
 * whole-site check and runs the analysis again.
 */
export const crawlSiteTask = task({
  id: "crawl-site",
  machine: "medium-1x",
  maxDuration: 900,
  queue: { concurrencyLimit: 2 },
  retry: { maxAttempts: 2 },
  run: async (payload: { workspaceId: string; requestedAt: string }, { ctx }) => {
    // Old payloads have no request identity. Never attach them to a newer crawl.
    if (!payload.requestedAt) return { status: "gone", message: "Please request a fresh crawl." };
    const db = adminClient();
    if (!db) throw new Error("SUPABASE_SECRET_KEY isn’t set in Trigger.dev, so the crawl can’t save its result.");
    const memory = monitorWorker();
    const result = await runFullCheck(db, payload.workspaceId, {
      requestedAt: payload.requestedAt, runId: ctx.run.id, attempt: ctx.attempt.number,
      crawl: { sample: memory.sample },
    }).finally(() => logger.info("Crawler memory", memory.stop()));
    // runFullCheck already recorded the terminal failure. A retry could
    // return "gone" for that request and mask the error in Trigger.
    if (result.status === "failed") {
      throw new AbortTaskRunError(result.message || "Website check failed.");
    }
    logger.info("crawl finished", { ...result });
    return result;
  },
});
