import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { adminEmails, isAdmin } from "@/lib/admin/access";
import { crawlHealth, scopeLabel, setupChecks, summarizeUsage, utcDay } from "@/lib/admin/overview";

const confirmed = "2026-12-01T00:00:00Z";

describe("Who can open the admin panel", () => {
  const env = { SEOFONIC_ADMIN_EMAILS: " Owner@Seofonic.com, not-an-email ,second@example.com" };

  it("reads a comma-separated allow-list, ignoring case and malformed entries", () => {
    expect([...adminEmails(env)]).toEqual(["owner@seofonic.com", "second@example.com"]);
    expect(adminEmails({}).size).toBe(0);
  });

  it("lets in only a confirmed address on the list", () => {
    expect(isAdmin({ id: "u1", email: "OWNER@seofonic.com", email_confirmed_at: confirmed }, env)).toBe(true);
    expect(isAdmin({ id: "u1", email: "owner@seofonic.com", email_confirmed_at: null }, env)).toBe(false);
    expect(isAdmin({ id: "u2", email: "someone@seofonic.com", email_confirmed_at: confirmed }, env)).toBe(false);
    expect(isAdmin(null, env)).toBe(false);
  });

  it("lets nobody in when the list is empty or missing", () => {
    const owner = { id: "u1", email: "owner@seofonic.com", email_confirmed_at: confirmed };
    expect(isAdmin(owner, {})).toBe(false);
    expect(isAdmin(owner, { SEOFONIC_ADMIN_EMAILS: "  ,  " })).toBe(false);
  });

  it("never matches part of an address", () => {
    const e = { SEOFONIC_ADMIN_EMAILS: "owner@seofonic.com" };
    expect(isAdmin({ id: "u", email: "xowner@seofonic.com", email_confirmed_at: confirmed }, e)).toBe(false);
    expect(isAdmin({ id: "u", email: "owner@seofonic.com.evil.io", email_confirmed_at: confirmed }, e)).toBe(false);
  });
});

describe("The admin panel's figures", () => {
  const now = Date.parse("2026-12-22T12:00:00Z");
  const today = utcDay(now);

  it("counts today's and this week's use for everyone and flags who hit their own limit", () => {
    const rows = [
      { scope: "*", operation: "crawl", day: today, used: 9 },
      { scope: "*", operation: "crawl", day: "2026-12-20", used: 4 },
      { scope: "*", operation: "crawl", day: "2026-12-10", used: 50 },
      { scope: "site-a", operation: "crawl", day: today, used: 8 },
      { scope: "site-b", operation: "crawl", day: today, used: 1 },
      { scope: "site-a", operation: "crawl", day: "2026-12-20", used: 8 },
    ];
    const { operations, atLimit } = summarizeUsage(rows, {}, now);
    const crawl = operations.find((o) => o.operation === "crawl")!;
    expect(crawl).toMatchObject({ today: 9, week: 13, capAll: 200, capEach: 8 });
    expect(atLimit).toEqual([{ scope: "site-a", operation: "crawl", used: 8 }]);
    expect(summarizeUsage(rows, { SEO_LIMIT_CRAWL: "20" }, now).atLimit).toEqual([]);
  });

  it("names a usage scope without guessing", () => {
    const sites = new Map([["site-a", "bakery.com"]]);
    const people = new Map([["user-1", "a@b.com"]]);
    expect(scopeLabel("site-a", sites, people)).toBe("bakery.com");
    expect(scopeLabel("user-1", sites, people)).toBe("a@b.com");
    expect(scopeLabel("public:abc", sites, people)).toMatch(/isn’t signed in/);
    expect(scopeLabel("gone", sites, people)).toMatch(/deleted/);
  });

  it("treats a crawl stuck past its deadline as failed", () => {
    const base = { owner_id: "o", created_at: today, trial_end: today, checked_at: null };
    const { counts, failures } = crawlHealth(
      [
        { ...base, id: "1", hostname: "a.com", crawl: { status: "done", requestedAt: "2026-12-22T10:00:00Z" } },
        { ...base, id: "2", hostname: "b.com", crawl: { status: "running", requestedAt: "2026-12-22T11:50:00Z", startedAt: "2026-12-22T11:50:00Z" } },
        { ...base, id: "3", hostname: "c.com", crawl: { status: "queued", requestedAt: "2026-12-22T09:00:00Z" } },
        { ...base, id: "4", hostname: "d.com", crawl: { status: "failed", requestedAt: "2026-12-22T08:00:00Z", finishedAt: "2026-12-22T08:05:00Z", message: "Blocked" } },
        { ...base, id: "5", hostname: "e.com", crawl: null },
      ],
      now,
    );
    expect(counts).toEqual({ running: 1, done: 1, failed: 2, never: 1 });
    expect(failures.map((f) => f.hostname)).toEqual(["c.com", "d.com"]);
  });

  it("says which server settings are set without showing values", () => {
    const checks = setupChecks({ SUPABASE_SERVICE_ROLE_KEY: "sb_secret_value_123", GOOGLE_ADS_CLIENT_ID: "ads_id_value_456" });
    const supa = checks.find((c) => c.label === "Supabase secret key")!;
    expect(supa.set).toBe(true);
    const ads = checks.find((c) => c.label.startsWith("Google Ads"))!;
    expect(ads.set).toBe(false);
    expect(ads.missing).not.toContain("GOOGLE_ADS_CLIENT_ID");
    expect(JSON.stringify(checks)).not.toMatch(/sb_secret_value_123|ads_id_value_456/);
  });
});

describe("The admin panel never reads website content", () => {
  it("selects only metadata from the websites table", () => {
    const src = readFileSync("src/lib/admin/load.ts", "utf8");
    const select = src.match(/from\("seofonic_workspaces"\)\s*\.select\("([^"]+)"\)/)![1];
    expect(select).not.toMatch(/(^|,\s*)state(\s*,|$)/);
    expect(select).not.toContain("*");
    expect(src).not.toMatch(/seofonic_search_connections"\)\.select\("[^"]*ciphertext/);
  });

  it("records the visit before reading anything", () => {
    const page = readFileSync("src/app/app/admin/page.tsx", "utf8");
    expect(page.indexOf("recordVisit(")).toBeGreaterThan(page.indexOf("requireAdmin()"));
    expect(page.indexOf("loadOverview(db)")).toBeGreaterThan(page.indexOf("recordVisit("));
  });
});
