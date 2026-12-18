import { execFileSync } from "node:child_process";
import { monitorWorker } from "@/lib/crawler/resources";

// The runtime may hide cgroup counters. Sum only this worker's descendants.
// RSS may double-count shared pages, so this is a conservative fallback.
export function descendantBytes(table: string, root: number) {
  const children = new Map<number, [number, number][]>();
  for (const line of table.trim().split("\n")) {
    const [pid, parent, kib] = line.trim().split(/\s+/).map(Number);
    if (!pid || !Number.isFinite(kib) || kib < 0) continue;
    const group = children.get(parent) ?? [];
    group.push([pid, kib]);
    children.set(parent, group);
  }
  const queue = [root];
  const seen = new Set(queue);
  let bytes = 0;
  for (const parent of queue) {
    for (const [pid, kib] of children.get(parent) ?? []) {
      if (seen.has(pid)) continue;
      seen.add(pid);
      queue.push(pid);
      bytes += kib * 1024;
    }
  }
  return bytes;
}

export function monitorCrawler() {
  let last = 0;
  let cached: number | undefined;
  return monitorWorker(() => {
    if (Date.now() - last < 1000) return cached;
    last = Date.now();
    try {
      const table = execFileSync("ps", ["-eo", "pid=,ppid=,rss="], {
        encoding: "utf8", timeout: 500, stdio: ["ignore", "pipe", "ignore"],
      });
      cached = descendantBytes(table, process.pid);
    } catch {
      cached = undefined;
    }
    return cached;
  });
}
