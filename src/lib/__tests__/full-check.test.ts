/**
 * The background job's save logic: the crawl result goes on the newest copy
 * of the workspace, and a change made meanwhile is kept, not overwritten.
 */
import http from "node:http";
import type { AddressInfo } from "node:net";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runFullCheck, saveChange } from "@/lib/crawler/fullCheck";
import type { WorkspaceState } from "@/lib/types";

type Row = { id: string; hostname: string; challenge: string; state: WorkspaceState; revision: number; trial_end: string };

/** Just enough of the Supabase query builder for fullCheck.ts. */
function fakeDb(row: Row, opts: { beforeUpdate?: () => void } = {}) {
  const db = {
    updates: 0,
    from() {
      let patch: Partial<Row> | null = null;
      const filters: [string, unknown][] = [];
      const matches = () =>
        filters.every(([k, v]) => (k === "trial_end>" ? row.trial_end > String(v) : row[k as keyof Row] === v));
      const run = () => {
        if (!patch) return { data: matches() ? structuredClone(row) : null };
        opts.beforeUpdate?.();
        if (!matches()) return { data: [] };
        Object.assign(row, structuredClone(patch));
        db.updates += 1;
        return { data: [{ id: row.id }] };
      };
      const q = {
        select: () => q,
        update: (p: Partial<Row>) => ((patch = p), q),
        eq: (k: string, v: unknown) => (filters.push([k, v]), q),
        gt: (k: string, v: unknown) => (filters.push([k + ">", v]), q),
        maybeSingle: async () => run(),
        then: (resolve: (v: unknown) => void) => resolve(run()),
      };
      return q;
    },
  };
  return db;
}
const asDb = (d: ReturnType<typeof fakeDb>) => d as unknown as SupabaseClient;

let base = "";
const server = http.createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(
      `<!doctype html><html><head><title>Home page of the save test site</title></head><body><h1>Home</h1><p>${"word ".repeat(150)}</p></body></html>`,
    );
  }
  res.writeHead(404, { "content-type": "text/plain" });
  res.end("missing");
});
beforeAll(async () => {
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((done) => server.close(() => done())));

const crawl = {
  render: false,
  guard: { navigation: async () => undefined, resource: () => true },
  fetchers: {
    fetchHtml: async (url: string) => {
      const res = await fetch(url);
      return { finalUrl: res.url, html: await res.text(), statusCode: res.status, loadTimeMs: 5, robotsHeader: "" };
    },
    fetchText: async (url: string) => {
      const res = await fetch(url);
      return { statusCode: res.status, contentType: res.headers.get("content-type") ?? "", text: await res.text() };
    },
    fieldData: async () => ({ status: "not_configured" as const }),
  },
};
const future = "2099-01-01T00:00:00.000Z";
const workspace = (state: Partial<WorkspaceState>): Row => ({
  id: "w1",
  hostname: "127.0.0.1",
  challenge: "c",
  revision: 3,
  trial_end: future,
  state: { websiteDomain: base + "/", crawl: { status: "queued", requestedAt: "2026-12-16T10:00:00.000Z" }, ...state } as WorkspaceState,
});

describe("saveChange", () => {
  it("re-reads and retries when someone saved meanwhile, keeping their change", async () => {
    const row = workspace({});
    let raced = false;
    const db = fakeDb(row, {
      beforeUpdate: () => {
        if (raced) return;
        raced = true;
        row.revision += 1;
        (row.state as WorkspaceState & { note?: string }).note = "typed by a person";
      },
    });
    expect(await saveChange(asDb(db), "w1", (s) => void (s.crawl = { status: "running", requestedAt: "x" }))).toBe(true);
    expect(row.state.crawl?.status).toBe("running");
    expect((row.state as WorkspaceState & { note?: string }).note).toBe("typed by a person");
    expect(row.revision).toBe(5);
  });

  it("saves nothing once the trial has ended", async () => {
    const row = { ...workspace({}), trial_end: "2000-01-01T00:00:00.000Z" };
    expect(await saveChange(asDb(fakeDb(row)), "w1", () => undefined)).toBe(false);
  });
});

describe("runFullCheck", () => {
  it("saves the crawl result and marks the crawl done", async () => {
    const row = workspace({});
    const db = fakeDb(row);
    const result = await runFullCheck(asDb(db), "w1", { crawl, analyse: false });
    expect(result).toMatchObject({ status: "done", pages: 1, rendered: 0 });
    expect(row.state.siteCheck?.mode).toBe("full");
    expect(row.state.siteCheck?.limit).toBe(100);
    expect(row.state.latestAudit?.url).toContain("127.0.0.1");
    expect(row.state.crawl).toMatchObject({ status: "done", requestedAt: "2026-12-16T10:00:00.000Z" });
    expect(row.state.crawl?.message).toBeUndefined();
  });

  it("marks the crawl failed, in plain words, when the home page moved to another site", async () => {
    const row = { ...workspace({}), hostname: "example.com" };
    const result = await runFullCheck(asDb(fakeDb(row)), "w1", { crawl, analyse: false });
    expect(result.status).toBe("failed");
    expect(row.state.crawl).toMatchObject({ status: "failed", message: expect.stringContaining("another website") });
    expect(row.state.siteCheck).toBeUndefined();
  });
});

describe("Trigger delivery identity", () => {
  it("does not pick up a newer request on behalf of an older job", async () => {
    const row = workspace({ crawl: { status: "queued", requestedAt: new Date().toISOString() } });
    const db = fakeDb(row);
    const result = await runFullCheck(asDb(db), "w1", { requestedAt: "older", crawl, analyse: false });
    expect(result.status).toBe("gone");
    expect(db.updates).toBe(0);
  });

  it("cannot overwrite a retry that arrived while saving a result", async () => {
    const requestedAt = new Date().toISOString();
    const row = workspace({ crawl: { status: "queued", requestedAt } });
    const next = new Date(Date.now() + 1000).toISOString();
    const db = fakeDb(row, {
      beforeUpdate() {
        if (row.state.crawl?.status === "running") {
          row.state.crawl = { status: "queued", requestedAt: next };
          row.revision++;
        }
      },
    });
    await runFullCheck(asDb(db), "w1", { requestedAt, crawl, analyse: false });
    expect(row.state.crawl).toEqual({ status: "queued", requestedAt: next });
    expect(row.state.siteCheck).toBeUndefined();
    expect(db.updates).toBe(1);
  });
});
