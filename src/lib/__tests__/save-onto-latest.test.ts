import { beforeEach, expect, it, vi } from "vitest";
import { saveOntoLatest, type Row } from "@/lib/store/workspace";
import type { WorkspaceState } from "@/lib/types";

// One stored workspace; an update only lands on the revision it was read at.
const db = { revision: 1, state: {} as Record<string, unknown>, member: "owner", failing: false };

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/store/tidy", () => ({ tidyState: (s: unknown) => s }));
vi.mock("@/lib/account", () => ({
  configured: () => true,
  account: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "me", email_confirmed_at: "yes" } } }) },
    from: (name: string) => ({
      select: () => ({
        order: () => ({ data: [stored()] }),
        eq: () =>
          name === "seofonic_members"
            ? { data: [{ workspace_id: "w", role: db.member }] }
            : { maybeSingle: () => ({ data: null }) },
      }),
      update: (next: { state: Record<string, unknown>; revision: number }) => {
        const filters: Record<string, unknown> = {};
        const chain = {
          eq: (k: string, v: unknown) => ((filters[k] = v), chain),
          gt: () => chain,
          select: () => chain,
          single: async () => {
            if (db.failing || filters.revision !== db.revision) return { error: { code: "PGRST116" } };
            Object.assign(db, structuredClone(next));
            return { error: null };
          },
        };
        return chain;
      },
    }),
  }),
}));

const stored = () => ({
  id: "w", hostname: "example.com", challenge: "c", trial_end: "2099-01-01", created_at: "2026-01-01",
  owner_id: db.member === "owner" ? "me" : "other", revision: db.revision, state: structuredClone(db.state),
});
const read = () => ({ ...stored(), role: "owner" }) as unknown as Row;
const analysis = { ranAt: "now" } as unknown as WorkspaceState["analysis"];
const add = (row: Row) => void (row.state.analysis = analysis);

beforeEach(() => Object.assign(db, { revision: 1, state: { keywords: [] }, member: "owner", failing: false }));

it("keeps both the result and an edit made while the work ran", async () => {
  const row = read();
  Object.assign(db, { revision: 2, state: { keywords: ["added meanwhile"] } });
  expect(await saveOntoLatest(row, add)).toBeUndefined();
  expect(db).toMatchObject({ revision: 3, state: { keywords: ["added meanwhile"], analysis } });
  expect(row).toMatchObject({ revision: 3, state: db.state });
});

it("stops without saving when the newest copy no longer fits the result", async () => {
  const row = read();
  Object.assign(db, { revision: 2, state: { keywords: ["changed"] } });
  const res = await saveOntoLatest(row, (r) => (r.state.keywords.length ? "Run it again." : add(r)));
  expect(res?.status).toBe(409);
  expect(await res?.json()).toEqual({ error: "Run it again." });
  expect(db).toMatchObject({ revision: 2, state: { keywords: ["changed"] } });
});

it("does not retry when the save failed for another reason or access was reduced", async () => {
  db.failing = true;
  const change = vi.fn(add);
  expect((await saveOntoLatest(read(), change))?.status).toBe(409);
  expect(change).toHaveBeenCalledTimes(1);

  const row = read();
  Object.assign(db, { failing: false, revision: 2, member: "viewer" });
  expect((await saveOntoLatest(row, add))?.status).toBe(409);
  expect(db.revision).toBe(2);
});
