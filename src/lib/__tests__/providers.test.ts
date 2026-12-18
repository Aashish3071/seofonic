import { once } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";
import { backgroundProvider, fullCrawlOn, startFullCrawl } from "../crawler/background";
import { cloudTasksProvider } from "../jobs/cloudTasks";
import { cloudTaskId, requestKey } from "../jobs/contract";
import { createWorker } from "../../workers/cloudRun";

const trigger = vi.hoisted(() => vi.fn());
vi.mock("@trigger.dev/sdk", () => ({ tasks: { trigger } }));
const job = { workspaceId: "f543b1f2-320c-44a4-b41b-33d774ead081", requestedAt: "2026-12-18T00:00:00.000Z" };
const config = {
  GCP_TASKS_QUEUE: "projects/demo/locations/us-central1/queues/crawl",
  GCP_RUN_ORIGIN: "https://worker-123.run.app",
  GCP_TASKS_INVOKER: "invoke@demo.iam.gserviceaccount.com",
  GCP_TASKS_ENQUEUER: "submit@demo.iam.gserviceaccount.com",
  GCP_WIF_AUDIENCE: "//iam.googleapis.com/projects/123/locations/global/workloadIdentityPools/demo/providers/vercel",
};
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); trigger.mockReset(); });

describe("background providers", () => {
  it("keeps the current task name, tags and deduplication key by default", async () => {
    vi.stubEnv("BACKGROUND_PROVIDER", undefined);
    vi.stubEnv("TRIGGER_SECRET_KEY", "test");
    trigger.mockResolvedValue({ id: "run-test" });
    expect(await startFullCrawl(job.workspaceId, job.requestedAt)).toEqual({ id: "run-test" });
    expect(trigger).toHaveBeenCalledWith("crawl-site", job, {
      idempotencyKey: "crawl-" + job.workspaceId + "-" + job.requestedAt, tags: ["workspace_" + job.workspaceId],
    });
  });
  it("disables missing or invalid configurations without switching queues", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(fullCrawlOn({})).toBe(false);
    expect(fullCrawlOn({ BACKGROUND_PROVIDER: "unknown", TRIGGER_SECRET_KEY: "test" })).toBe(false);
    expect(fullCrawlOn({ BACKGROUND_PROVIDER: "cloud-run", TRIGGER_SECRET_KEY: "test" })).toBe(false);
    expect(backgroundProvider({ BACKGROUND_PROVIDER: "cloud-run", ...config })).toBeTruthy();
    expect(trigger).not.toHaveBeenCalled();
  });
  it("sends a private task with a stable identity and delivers retries to the same worker", async () => {
    const send = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    const provider = cloudTasksProvider(config, async () => "test", send);
    const { id } = await provider.enqueue(job);
    expect(id).toBe(cloudTaskId(job));
    expect(id).not.toBe(cloudTaskId({ ...job, requestedAt: "2026-12-18T01:00:00.000Z" }));
    expect(requestKey(job)).toContain(job.workspaceId);
    const [endpoint, init] = send.mock.calls[0];
    expect(endpoint).toBe("https://cloudtasks.googleapis.com/v2/" + config.GCP_TASKS_QUEUE + "/tasks");
    const { task } = JSON.parse(init.body);
    expect(task.name).toBe(config.GCP_TASKS_QUEUE + "/tasks/" + id);
    expect(task.httpRequest.url).toBe(config.GCP_RUN_ORIGIN + "/crawl");
    expect(task.httpRequest.oidcToken).toEqual({ serviceAccountEmail: config.GCP_TASKS_INVOKER, audience: config.GCP_RUN_ORIGIN });
    const body = Buffer.from(task.httpRequest.body, "base64").toString();
    expect(JSON.parse(body)).toEqual(job);
    const execute = vi.fn().mockRejectedValueOnce(new Error("temporary")).mockResolvedValue({ status: "done" });
    const server = createWorker(execute);
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const address = server.address();
      if (!address || typeof address === "string") throw Error("Port unavailable");
      const post = (name: string, retry: string, data = body) => fetch("http://127.0.0.1:" + address.port + "/crawl", {
        method: "POST", body: data, headers: { ...task.httpRequest.headers,
          "x-cloudtasks-taskname": name, "x-cloudtasks-taskretrycount": retry },
      });
      expect((await post("wrong", "0")).status).toBe(400);
      expect((await post(id, "0", "{}")).status).toBe(400);
      expect((await post(id, "0", "x".repeat(5000))).status).toBe(413);
      expect(execute).not.toHaveBeenCalled();
      expect((await post(id, "0")).status).toBe(503);
      expect((await post(id, "1")).status).toBe(204);
      expect(execute).toHaveBeenLastCalledWith(job, { runId: id, attempt: 2 }, expect.any(Function));
      execute.mockResolvedValueOnce({ status: "failed" });
      expect((await post(id, "1")).status).toBe(204);
      expect(trigger).not.toHaveBeenCalled();
    } finally { server.close(); }
  });
  it("accepts already queued tasks but surfaces permission errors", async () => {
    const send = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: { status: "ALREADY_EXISTS" } }, { status: 409 }))
      .mockResolvedValueOnce(new Response("", { status: 403 }));
    const provider = cloudTasksProvider(config, async () => "test", send);
    expect(await provider.enqueue(job)).toEqual({ id: cloudTaskId(job) });
    await expect(provider.enqueue(job)).rejects.toThrow("403");
  });
});
