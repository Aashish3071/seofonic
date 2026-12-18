import { describe, expect, it } from "vitest";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import {
  fieldEvidence,
  fieldStatus,
  parseCrux,
  rate,
  type FieldDataResult,
} from "@/lib/crawler/fieldData";
import { dueDateFor, isOpenTask, syncAuditTasks } from "@/lib/tasks/fromAudit";

const page = (head: string) => `<!doctype html><html lang="en"><head>${head}</head><body><h1>Plumbing in Leeds</h1></body></html>`;
const goodHead = `
  <title>Emergency plumbers in Leeds, open 24 hours</title>
  <meta name="description" content="Book a plumber in Leeds for leaks, boilers and blocked drains. Same-day visits with fixed prices quoted before we start." />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="canonical" href="https://example.com/" />
  <script type="application/ld+json">{"@context":"https://schema.org"}</script>`;

const crux = (lcp: number, inp: number, cls: string) => ({
  record: {
    key: { url: "https://example.com/" },
    metrics: {
      largest_contentful_paint: { percentiles: { p75: lcp } },
      interaction_to_next_paint: { percentiles: { p75: inp } },
      cumulative_layout_shift: { percentiles: { p75: cls } },
    },
    collectionPeriod: { lastDate: { year: 2026, month: 12, day: 9 } },
  },
});

describe("Real-visitor speed", () => {
  it("rates values against Google's thresholds", () => {
    expect(rate("lcp", 2500)).toBe("good");
    expect(rate("lcp", 3200)).toBe("needs_improvement");
    expect(rate("inp", 650)).toBe("poor");
    expect(rate("cls", 0.05)).toBe("good");
  });

  it("reads a Chrome UX Report answer, including CLS sent as text", () => {
    const data = parseCrux(crux(1800, 150, "0.04"), "page");
    expect(data?.cls?.p75).toBe(0.04);
    expect(data?.collectedTo).toBe("2026-12-09");
    expect(fieldStatus({ status: "ok", data: data! })).toBe("pass");
  });

  it("returns nothing when Google has no metrics", () => {
    expect(parseCrux({ record: { metrics: {} } }, "site")).toBeNull();
  });

  it("scores the check only when Google publishes data", () => {
    const slow: FieldDataResult = {
      status: "ok",
      data: parseCrux(crux(4800, 180, "0.02"), "page")!,
    };
    const withData = analyzeHtmlForAudit({
      url: "https://example.com/",
      html: page(goodHead),
      statusCode: 200,
      loadTimeMs: 100,
      fieldData: slow,
      robotsTxt: { statusCode: 200, contentType: "text/plain", text: "User-agent: *\nAllow: /\n" },
      llmsTxt: { statusCode: 200, contentType: "text/markdown", text: "# Example\n\n> A sample site.\n\n- [Home](https://example.com/)\n" },
    }).report;
    const speed = withData.checks.find((c) => c.id === "chk-cwv")!;
    expect(speed.status).toBe("fail");
    expect(speed.weight).toBeGreaterThan(0);
    expect(withData.unknownChecksCount).toBe(0);
    expect(withData.healthScore).toBeLessThan(100);
    expect(withData.issues.map((i) => i.id)).toContain("iss-cwv");

    const noData = analyzeHtmlForAudit({
      url: "https://example.com/",
      html: page(goodHead),
      statusCode: 200,
      loadTimeMs: 100,
      fieldData: { status: "no_data" },
    }).report;
    expect(noData.checks.find((c) => c.id === "chk-cwv")!.weight).toBe(0);
    // No data from Google leaves the score exactly as if the check didn't exist.
    const without = analyzeHtmlForAudit({
      url: "https://example.com/",
      html: page(goodHead),
      statusCode: 200,
      loadTimeMs: 100,
    }).report;
    expect(noData.healthScore).toBe(without.healthScore);
    expect(fieldEvidence({ status: "no_data" })).toMatch(/doesn’t publish/);
  });
});

describe("Audit findings become tasks", () => {
  const now = new Date("2026-12-14T10:00:00Z");
  const audit = (head: string) =>
    analyzeHtmlForAudit({
      url: "https://example.com/",
      html: page(head),
      statusCode: 200,
      loadTimeMs: 100,
    }).report;

  it("creates one task per finding with an owner and a due date", () => {
    const report = audit("<title>Hi</title>");
    const tasks = syncAuditTasks([], report, now);
    expect(tasks).toHaveLength(report.issues.length);
    for (const task of tasks) {
      expect(task.owner).toBe("You");
      expect(task.dueDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(task.lifecycle).toBe("queued");
    }
    const title = tasks.find((t) => t.sourceIssueId === "iss-title")!;
    expect(title.dueDate).toBe(dueDateFor("high", now));
    expect(title.dueDate).toBe("2026-12-19");
  });

  it("doesn't duplicate tasks and keeps the owner and date someone set", () => {
    const report = audit("<title>Hi</title>");
    const first = syncAuditTasks([], report, now).map((t) =>
      t.sourceIssueId === "iss-title" ? { ...t, owner: "Priya", dueDate: "2027-01-05" } : t,
    );
    const second = syncAuditTasks(first, audit("<title>Hi</title>"), now);
    expect(second).toHaveLength(first.length);
    const title = second.find((t) => t.sourceIssueId === "iss-title")!;
    expect(title.owner).toBe("Priya");
    expect(title.dueDate).toBe("2027-01-05");
  });

  it("closes tasks the next check no longer finds, and reopens ones still there", () => {
    const tasks = syncAuditTasks([], audit("<title>Hi</title>"), now).map((t) =>
      t.sourceIssueId === "iss-schema" ? { ...t, lifecycle: "monitoring" as const } : t,
    );
    // Fix everything except structured data.
    const fixed = audit(goodHead.replace(/<script[^]*<\/script>/, ""));
    const after = syncAuditTasks(tasks, fixed, now);
    const schema = after.find((t) => t.sourceIssueId === "iss-schema")!;
    expect(schema.lifecycle).toBe("queued");
    const title = after.find((t) => t.sourceIssueId === "iss-title")!;
    expect(title.lifecycle).toBe("executed_verified");
    expect(isOpenTask(title)).toBe(false);
  });

  it("does not verify a fix when the latest check is missing or inconclusive", () => {
    const tasks = syncAuditTasks([], audit("<title>Hi</title>"), now);
    const fixed = audit(goodHead);
    for (const checks of [[], fixed.checks.map(c => ({...c, status: "unknown" as const}))]) {
      const after = syncAuditTasks(tasks, { ...fixed, checks }, now);
      expect(after.find(t => t.sourceIssueId === "iss-title")?.lifecycle).toBe("queued");
    }
  });

  it("leaves tasks for other pages alone", () => {
    const other = syncAuditTasks([], { ...audit("<title>Hi</title>"), url: "https://example.com/about" }, now);
    const after = syncAuditTasks(other, audit(goodHead), now);
    expect(after.filter((t) => t.targetUrl === "https://example.com/about").every((t) => t.lifecycle === "queued")).toBe(true);
  });
});
