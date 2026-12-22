import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import type { Recommendation } from "@/lib/engine/recommend";
import type { Analysis } from "@/lib/engine/run";
import { findAlerts } from "@/lib/reports/alerts";
import { buildReport, hasContent, reportPeriod } from "@/lib/reports/build";
import { renderAlerts, renderReport } from "@/lib/reports/render";
import { logId, planWorkspace, reportsDue, type Recipient } from "@/lib/reports/schedule";
import { readUnsubscribeToken, unsubscribeToken } from "@/lib/email/links";
import { sendEmail } from "@/lib/email/send";
import type { ArticleRecord, SeoTaskRecord, WorkspaceState } from "@/lib/types";

const html = `<!doctype html><html lang="en"><head><title>Plumbers in Leeds</title></head><body><h1>Plumbers in Leeds</h1></body></html>`;
const MONDAY = new Date("2026-12-21T07:00:00Z");
const USER = "11111111-1111-4111-8111-111111111111";
const links = { workspace: "https://www.seofonic.com/app", settings: "https://www.seofonic.com/app/account#emails", unsubscribe: "https://www.seofonic.com/api/email/unsubscribe?t=x" };

function state(extra: Partial<WorkspaceState> = {}): WorkspaceState {
  const { report, extractedProfile } = analyzeHtmlForAudit({ url: "https://plumbing.test/", statusCode: 200, loadTimeMs: 200, html });
  return {
    organizationName: "Leeds Plumbing",
    websiteDomain: "https://plumbing.test",
    marketLocale: "Leeds, United Kingdom",
    plan: "starter",
    agentMode: "supervised",
    monthlyArticlesUsed: 0,
    monthlyArticlesLimit: 4,
    businessProfile: extractedProfile,
    latestAudit: report,
    keywords: [],
    competitors: [],
    articles: [],
    tasks: [],
    gscMetrics: [],
    recommendations: [],
    integrations: [],
    ...extra,
  };
}

function task(extra: Partial<SeoTaskRecord>): SeoTaskRecord {
  return {
    id: "t1", title: "Add a page title", category: "metadata", lifecycle: "queued", evidence: "No title.",
    expectedBenefit: "", effort: "low", riskLevel: "low", requiresApproval: false,
    targetUrl: "https://plumbing.test/", createdAt: "2026-12-01T00:00:00Z", sourceIssueId: "i1", ...extra,
  };
}

function article(extra: Partial<ArticleRecord>): ArticleRecord {
  return {
    id: "a1", title: "How to fix a leaking tap", seoTitle: "", metaDescription: "", slug: "leaking-tap",
    primaryKeyword: "leaking tap", secondaryKeywords: [], intent: "informational", state: "researched",
    wordCount: 0, scheduledDate: null, wordpressPostId: null, wordpressStatus: "none",
    qa: { factualEvidence: null, intent: null, originality: null, relevance: 0, readability: null, onPageSeo: 0, weightedScore: 0, passed: false, hardFailures: [], ymylReviewRequired: false },
    sources: [], bodyMarkdown: "", updatedAt: "2026-12-01T00:00:00Z", ...extra,
  };
}

function action(extra: Partial<Recommendation>): Recommendation {
  return {
    id: "r1", findingId: "f1", ruleId: "T1", ruleVersion: 1, ruleName: "Robots", actionType: "fix",
    title: "Let Google read your site", why: "robots.txt blocks Googlebot.", evidence: [], draft: null,
    gain: {} as Recommendation["gain"], confidence: "high", effort: "small", severity: "critical", blocker: true,
    owner: "You", fixBy: "2026-12-23", checkAfter: { days: null, label: "next page check" },
    status: "open", stakeShare: 1, ...extra,
  };
}

function analysis(extra: Partial<Analysis>): Analysis {
  return {
    engineVersion: 1, ranAt: "2026-12-20T02:30:00Z", asOf: "2026-12-20", window: null, sources: [],
    scores: { search: { period: null } } as unknown as Analysis["scores"],
    curve: null, ruleRuns: [], findings: [], actions: [], worthALook: [], closed: [], ...extra,
  };
}

describe("report periods", () => {
  it("covers the last full Monday-to-Sunday week and the last calendar month", () => {
    expect(reportPeriod("weekly", MONDAY)).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(reportPeriod("weekly", new Date("2026-12-23T07:00:00Z"))).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(reportPeriod("monthly", new Date("2027-01-01T07:00:00Z"))).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });
  it("sends weekly on Monday (Tuesday catches up) and monthly on the 1st (the 2nd catches up)", () => {
    expect(reportsDue(MONDAY).map((d) => d.kind)).toEqual(["weekly"]);
    expect(reportsDue(new Date("2026-12-23T07:00:00Z"))).toEqual([]);
    expect(reportsDue(new Date("2027-02-01T07:00:00Z"))).toEqual([
      { kind: "weekly", key: "2027-01-25" },
      { kind: "monthly", key: "2027-01" },
    ]);
  });
});

describe("buildReport", () => {
  it("uses only what happened in the period and what is waiting", () => {
    const s = state({
      tasks: [
        task({ id: "done", lifecycle: "executed_verified", checkedAt: "2026-12-16T02:30:00Z" }),
        task({ id: "old", title: "Old fix", lifecycle: "executed_verified", checkedAt: "2026-11-01T02:30:00Z" }),
        task({ id: "due", title: "Shorten the meta description", dueDate: "2026-12-24" }),
      ],
      articles: [
        article({ id: "p", title: "Boiler guide", state: "published", publication: { method: "manual", url: "https://plumbing.test/boiler", externalId: null, deliveryId: "d", at: "2026-12-18T10:00:00Z", by: "Sam" } }),
        article({ id: "w", title: "Radiator guide", state: "pending approval" }),
        article({ id: "s", title: "Drain guide", state: "scheduled", scheduledDate: "2026-12-26" }),
      ],
      analysis: analysis({ actions: [action({}), action({ id: "r2", findingId: "f2", title: "Answer more questions", severity: "medium", blocker: false })] }),
    });
    const r = buildReport(s, "plumbing.test", "weekly", MONDAY);
    expect(r.completedTasks.map((l) => l.title)).toEqual(["Add a page title"]);
    expect(r.publishedArticles).toEqual([{ title: "Boiler guide", url: "https://plumbing.test/boiler" }]);
    expect(r.pendingApprovals.map((l) => l.title)).toEqual(["Radiator guide"]);
    expect(r.upcoming.map((l) => l.title)).toEqual(["Shorten the meta description", "Drain guide"]);
    expect(r.issues.map((l) => l.title)).toEqual(["Let Google read your site"]);
    expect(r.opportunities.map((l) => l.title)).toEqual(["Answer more questions"]);
    expect(r.search).toBeNull();
    expect(hasContent(r)).toBe(true);
  });

  it("shows search figures only when Search Console measured them", () => {
    const m = (value: number | null, label: "measured" | "estimated" | "not_available") => ({ value, unit: "clicks", label, source: "search_console" });
    const scores = {
      search: {
        period: { from: "2026-11-20", to: "2026-12-17" },
        clicks: m(120, "measured"), impressions: m(4000, "estimated"), ctr: m(null, "not_available"), position: m(null, "not_available"),
        previous: { clicks: m(100, "measured"), impressions: m(null, "not_available"), ctr: m(null, "not_available"), position: m(null, "not_available") },
      },
    } as unknown as Analysis["scores"];
    const r = buildReport(state({ analysis: analysis({ scores }) }), "plumbing.test", "weekly", MONDAY);
    expect(r.search?.rows).toEqual([{ label: "Clicks from Google", unit: "", now: 120, before: 100 }]);
    const mail = renderReport(r, links);
    expect(mail.text).toContain("Clicks from Google: 120 (100 in the 28 days before)");
    expect(mail.text).not.toContain("4,000");
  });

  it("has nothing to say before the website has been checked", () => {
    const s = state();
    s.latestAudit = { ...s.latestAudit, crawledAt: "", knownChecksCount: 0 };
    expect(hasContent(buildReport(s, "plumbing.test", "weekly", MONDAY))).toBe(false);
  });
});

describe("findAlerts", () => {
  it("raises recent failures, lost connections, critical problems and a used-up allowance", () => {
    const s = state({
      crawl: { status: "failed", requestedAt: "2026-12-21T02:30:00Z", finishedAt: "2026-12-21T02:31:00Z", message: "The site didn’t answer." },
      searchConsole: { property: "sc-domain:plumbing.test", checkedAt: "2026-12-20T09:00:00Z", ok: false, message: "No access." },
      articles: [article({ publishError: { at: "2026-12-20T09:00:00Z", message: "Webhook answered 500." } })],
      analysis: analysis({ actions: [action({}), action({ id: "r2", findingId: "f2", severity: "high" })] }),
      monthlyArticlesUsed: 4,
      articlesMonth: "2026-12",
    });
    const kinds = findAlerts(s, MONDAY).map((a) => a.key);
    expect(kinds).toEqual([
      "crawl_failed:2026-12-21T02:30:00Z",
      "publish_failed:a1:2026-12-20T09:00:00Z",
      "search_console:2026-12-20T09:00:00Z",
      "critical:f1",
      "articles_used_up:2026-12",
    ]);
  });
  it("ignores events older than a few days and last month's allowance", () => {
    const s = state({
      searchConsole: { property: "sc-domain:plumbing.test", checkedAt: "2026-12-01T09:00:00Z", ok: false },
      analysis: analysis({ ranAt: "2026-12-01T02:30:00Z", actions: [action({})] }),
      monthlyArticlesUsed: 4,
      articlesMonth: "2026-11",
    });
    expect(findAlerts(s, MONDAY)).toEqual([]);
  });
});

describe("planWorkspace", () => {
  const person = (extra: Partial<Recipient> = {}): Recipient => ({
    workspace_id: "w1", hostname: "plumbing.test", user_id: USER, email: "sam@plumbing.test", role: "owner",
    weekly: true, monthly: true, alerts: true, ...extra,
  });
  const alert = { key: "critical:f1", kind: "critical_issue" as const, title: "Fix it", detail: "Because.", path: "/app" };

  it("skips what each person turned off or already got", () => {
    const sent = new Set([logId({ workspace_id: "w1", user_id: USER, kind: "alert", key: "critical:f1" })]);
    const plan = planWorkspace([person(), person({ user_id: "u2", email: "a@b.test", weekly: false })], [alert], sent, MONDAY);
    expect(plan.map((p) => [p.recipient.user_id, p.kind, p.keys])).toEqual([
      [USER, "weekly", ["2026-12-14"]],
      ["u2", "alert", ["critical:f1"]],
    ]);
  });
});

describe("rendering", () => {
  it("escapes text taken from the website and includes the turn-off links", () => {
    const mail = renderAlerts("plumbing.test", [{ key: "k", kind: "failed_job", title: "<script>alert(1)</script>", detail: "a & b", path: "/app" }], links);
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain(links.unsubscribe);
    expect(mail.text).toContain("Change which emails you get");
  });
  it("never links to an address that isn't http or https", () => {
    const s = state({ articles: [article({ state: "published", publication: { method: "manual", url: "javascript:alert(1)", externalId: null, deliveryId: "d", at: "2026-12-18T10:00:00Z", by: "Sam" } })] });
    const mail = renderReport(buildReport(s, "plumbing.test", "weekly", MONDAY), links);
    expect(mail.html).not.toContain("javascript:");
  });
});

describe("unsubscribe links", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("only work unchanged, and only with CRON_SECRET set", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(unsubscribeToken(USER, "weekly")).toBeNull();
    vi.stubEnv("CRON_SECRET", "a-long-random-secret-for-tests");
    const t = unsubscribeToken(USER, "weekly")!;
    expect(readUnsubscribeToken(t)).toEqual({ userId: USER, kind: "weekly" });
    expect(readUnsubscribeToken(t.replace(".weekly.", ".alerts."))).toBeNull();
    expect(readUnsubscribeToken(t.slice(0, -2) + "xx")).toBeNull();
    vi.stubEnv("CRON_SECRET", "another-secret");
    expect(readUnsubscribeToken(t)).toBeNull();
  });
});

describe("sendEmail", () => {
  afterEach(() => vi.unstubAllEnvs());
  const mail = { to: "sam@plumbing.test", subject: "Hi", html: "<p>Hi</p>", text: "Hi", idempotencyKey: "k1", unsubscribeUrl: "https://www.seofonic.com/u" };

  it("sends nothing until RESEND_API_KEY and EMAIL_FROM are both set", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "");
    const fetcher = vi.fn();
    expect((await sendEmail(mail, fetcher as unknown as typeof fetch)).ok).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("posts to Resend with the idempotency key and one-click unsubscribe", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "SEOFonic <reports@seofonic.com>");
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "em_1" }), { status: 200 }));
    expect(await sendEmail(mail, fetcher as unknown as typeof fetch)).toEqual({ ok: true, id: "em_1" });
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>)["idempotency-key"]).toBe("k1");
    const body = JSON.parse(String(init.body));
    expect(body.to).toEqual(["sam@plumbing.test"]);
    expect(body.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });
  it("reports Resend's refusal without throwing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "reports@seofonic.com");
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ message: "Domain not verified" }), { status: 403 }));
    expect(await sendEmail(mail, fetcher as unknown as typeof fetch)).toEqual({ ok: false, error: "Resend answered 403: Domain not verified" });
  });
});
