import { tasks } from "@trigger.dev/sdk";
import type { crawlSiteTask } from "@/trigger/crawl-site";
import { requestKey, type BackgroundProvider } from "./contract";

export const triggerProvider: BackgroundProvider = {
  async enqueue(message) {
    const handle = await tasks.trigger<typeof crawlSiteTask>("crawl-site", message, {
      idempotencyKey: requestKey(message),
      tags: [`workspace_${message.workspaceId}`],
    });
    return { id: handle.id };
  },
};
