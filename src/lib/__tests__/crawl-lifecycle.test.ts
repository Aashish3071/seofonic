import { describe, expect, it } from "vitest";
import { crawlInFlight, currentRequest, visibleCrawl } from "../crawler/lifecycle";
import { workspaceOrigin } from "../site";

const requestedAt = "2026-12-01T10:00:00Z";
const queued = { status: "queued" as const, requestedAt };
const deadline = Date.parse(requestedAt) + 30 * 60_000;

describe("workspace crawl lifecycle", () => {
  it("shows a retry after a worker never starts, without changing saved history", () => {
    expect(visibleCrawl(queued, deadline - 1)).toBe(queued);
    expect(visibleCrawl(queued, deadline)?.status).toBe("failed");
    expect(queued.status).toBe("queued");
    expect(crawlInFlight({ ...queued, requestedAt: "invalid" })).toBe(false);
  });
  it("gives running jobs their own deadline and never expires completed jobs", () => {
    const running = { ...queued, status: "running" as const, startedAt: new Date(deadline - 1).toISOString() };
    expect(visibleCrawl(running, deadline)).toBe(running);
    expect(visibleCrawl(running, deadline + 30 * 60_000)?.status).toBe("failed");
    expect(visibleCrawl({ ...queued, status: "done" }, deadline)?.status).toBe("done");
  });
  it("refuses old, expired and already completed deliveries", () => {
    expect(currentRequest(queued, requestedAt, deadline - 1)).toBe(true);
    expect(currentRequest(queued, "older", deadline - 1)).toBe(false);
    expect(currentRequest(queued, requestedAt, deadline)).toBe(false);
    expect(currentRequest({ ...queued, status: "done" }, requestedAt, deadline - 1)).toBe(false);
  });
  it("uses the registered site instead of a mismatched stored address", () => {
    expect(workspaceOrigin("shop.test", "https://other.test")).toBe("https://shop.test");
    expect(workspaceOrigin("shop.test", "https://www.shop.test/blog")).toBe("https://www.shop.test");
  });
});
