import { crawlMessage, type BackgroundProvider, type Env } from "@/lib/jobs/contract";
import { cloudTasksConfig, cloudTasksProvider } from "@/lib/jobs/cloudTasks";
import { triggerProvider } from "@/lib/jobs/trigger";

export { crawlInFlight } from "./lifecycle";

export function backgroundProvider(env: Env = process.env): BackgroundProvider | null {
  const selected = env.BACKGROUND_PROVIDER?.trim() || "trigger";
  if (selected === "trigger") return env.TRIGGER_SECRET_KEY?.trim() ? triggerProvider : null;
  if (selected === "cloud-run") {
    const config = cloudTasksConfig.safeParse(env);
    if (config.success) return cloudTasksProvider(config.data);
  }
  // Never submit to a second queue when configuration is incomplete.
  console.error("Invalid background provider configuration. Full crawls disabled.");
  return null;
}

export function fullCrawlOn(env: Env = process.env) {
  return backgroundProvider(env) !== null;
}

export async function startFullCrawl(workspaceId: string, requestedAt: string) {
  const provider = backgroundProvider();
  if (!provider) throw new Error("Background processing is unavailable.");
  const handle = await provider.enqueue(crawlMessage.parse({ workspaceId, requestedAt }));
  console.info("Background crawl submitted", { runId: handle.id, requestedAt });
  return handle;
}
