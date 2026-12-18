import { createServer } from "node:http";
import { cloudTaskId, crawlMessage } from "@/lib/jobs/contract";
import { executeCrawl } from "@/lib/jobs/execute";

// Only deploy behind Cloud Run IAM with the dedicated invoker identity.
// Cloud Tasks headers identify a delivery, they do not authenticate it.
export function createWorker(execute = executeCrawl) {
  return createServer(async (req, res) => {
    const finish = (status: number) => { res.writeHead(status).end(); };
    if (req.method !== "POST" || req.url !== "/crawl") return finish(404);
    if (req.headers["content-type"]?.split(";")[0] !== "application/json") return finish(415);
    const id = req.headers["x-cloudtasks-taskname"];
    const retries = req.headers["x-cloudtasks-taskretrycount"];
    if (typeof id !== "string" || typeof retries !== "string" || !/^\d{1,6}$/.test(retries)) return finish(400);
    let message;
    try {
      const chunks: Buffer[] = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 4096) return finish(413);
        chunks.push(chunk);
      }
      message = crawlMessage.parse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    } catch { return finish(400); }
    if (cloudTaskId(message) !== id) return finish(400);
    try {
      const result = await execute(message, { runId: id, attempt: Number(retries) + 1 },
        (event, fields) => console.info(JSON.stringify({ event, id, ...fields })));
      // A terminal failure is already saved. Only thrown errors need redelivery.
      console.info(JSON.stringify({ id, status: result.status, pages: result.pages }));
      finish(204);
    } catch {
      console.error("Retryable crawl execution error", { id });
      finish(503);
    }
  });
}
