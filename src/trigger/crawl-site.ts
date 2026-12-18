import { AbortTaskRunError, logger, task } from "@trigger.dev/sdk";
import { crawlMessage, type CrawlMessage } from "@/lib/jobs/contract";
import { executeCrawl } from "@/lib/jobs/execute";

export const crawlSiteTask = task({
  id: "crawl-site",
  machine: "medium-1x",
  maxDuration: 900,
  queue: { concurrencyLimit: 2 },
  retry: { maxAttempts: 2 },
  run: async (payload: CrawlMessage, { ctx }) => {
    const parsed = crawlMessage.safeParse(payload);
    if (!parsed.success) return { status: "gone", message: "Please request a fresh crawl." };
    const result = await executeCrawl(parsed.data, {
      runId: ctx.run.id, attempt: ctx.attempt.number,
    }, (event, fields) => logger.info(event, fields));
    if (result.status === "failed") {
      throw new AbortTaskRunError(result.message || "Website check failed.");
    }
    logger.info("crawl finished", { ...result });
    return result;
  },
});
