import { createHash } from "node:crypto";
import { z } from "zod";

export const crawlMessage = z.object({
  workspaceId: z.string().uuid(),
  requestedAt: z.string().datetime(),
}).strict();
export type CrawlMessage = z.infer<typeof crawlMessage>;
export type Delivery = { runId: string; attempt: number };
export type Env = Record<string, string | undefined>;
export interface BackgroundProvider {
  enqueue(message: CrawlMessage): Promise<{ id: string }>;
}

export function requestKey(message: CrawlMessage) {
  return `crawl-${message.workspaceId}-${message.requestedAt}`;
}

export function cloudTaskId(message: CrawlMessage) {
  return "crawl-" + createHash("sha256").update(requestKey(message)).digest("hex");
}
