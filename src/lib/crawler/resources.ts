import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

const MB = 1024 ** 2;
export const HTML_LIMIT = 2 * MB;

// Count decoded bytes as they arrive, even for gzip and chunked responses.
export async function readLimited(response: Response, limit: number, truncate = false) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let remaining = limit;
  let text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value.byteLength > remaining) {
        await reader.cancel().catch(() => {});
        if (!truncate) throw new Error("Page exceeds the HTML download limit.");
        text += decoder.decode(value.subarray(0, remaining), { stream: true });
        break;
      }
      remaining -= value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

export class MemoryPressure extends Error {}

function bytes(file: string) {
  try { return Number(readFileSync(file, "utf8").trim()) || 0; } catch { return 0; }
}

export function monitorWorker(children?: () => number | undefined) {
  const root = "/sys/fs/cgroup/";
  const v2 = bytes(root + "memory.max");
  const v1 = bytes(root + "memory/memory.limit_in_bytes");
  const limit = Math.min(v2 || v1 || Infinity, process.constrainedMemory?.() || Infinity, 2048 * MB);
  const counter = v2 || !v1 ? "memory.current" : "memory/memory.usage_in_bytes";
  let peak = 0;
  let peakRss = 0;
  let peakTree = 0;
  let measured = false;
  function sample() {
    const rss = process.memoryUsage.rss();
    const container = bytes(root + counter) || bytes(root + "memory/memory.usage_in_bytes");
    if (container) measured = true;
    peakRss = Math.max(peakRss, rss);
    peak = Math.max(peak, container);
    const childBytes = container ? undefined : children?.();
    const tree = rss + (childBytes ?? 0);
    if (childBytes !== undefined) peakTree = Math.max(peakTree, tree);
    return (container || tree) / limit;
  }
  sample();
  const timer = setInterval(sample, 1000);
  timer.unref();
  return {
    sample,
    stop() {
      sample();
      clearInterval(timer);
      return {
        budgetMiB: Math.round(limit / MB),
        peakContainerMiB: measured ? Math.ceil(peak / MB) : null,
        peakProcessTreeMiB: peakTree ? Math.ceil(peakTree / MB) : null,
        peakNodeMiB: Math.ceil(peakRss / MB),
      };
    },
  };
}

// Bound waits so a busy worker can release its slot and retry from a checkpoint.
export async function slots(sample: () => number, browser = false) {
  for (let i = 0; i <= 5; i++) {
    const used = sample();
    if (used >= 0.90) break;
    if (used < (browser ? 0.75 : 0.85)) return used < 0.60 ? 4 : used < 0.75 ? 2 : 1;
    if (i < 5) await delay(1000);
  }
  throw new MemoryPressure("The crawler needs more memory to continue safely.");
}
