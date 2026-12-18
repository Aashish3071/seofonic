import { runFullCheck } from "@/lib/crawler/fullCheck";
import { adminClient } from "@/lib/store/admin";
import { monitorCrawler } from "./workerMemory";
import type { CrawlMessage, Delivery } from "./contract";

export async function executeCrawl(
  payload: CrawlMessage,
  delivery: Delivery,
  log: (event: string, fields: Record<string, unknown>) => void,
) {
  const db = adminClient();
  if (!db) throw new Error("The worker needs a Supabase server credential to save results.");
  const memory = monitorCrawler();
  try {
    return await runFullCheck(db, payload.workspaceId, {
      requestedAt: payload.requestedAt,
      ...delivery,
      crawl: { sample: memory.sample },
    });
  } finally {
    log("Crawler memory", memory.stop());
  }
}
