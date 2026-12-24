import dns from "node:dns/promises";
import { afterEach, expect, it, vi } from "vitest";
import { auditChecks } from "@/components/site/AuditHero";
import { faqs } from "@/components/site/faqs";
import { safeFetchHtml } from "@/lib/crawler/audit";
import { validatePublicCrawlUrl } from "@/lib/crawler/ssrf";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
const lookupFails = (code: string) =>
  vi.spyOn(dns, "lookup").mockRejectedValue(Object.assign(new Error(`getaddrinfo ${code} typo.example`), { code }));

it("explains a mistyped address in plain words", async () => {
  lookupFails("ENOTFOUND");
  await expect(validatePublicCrawlUrl("typo.example")).rejects.toThrow(
    "We couldn’t find a website at typo.example. Check the spelling.",
  );
  lookupFails("EAI_AGAIN");
  await expect(validatePublicCrawlUrl("typo.example")).rejects.toThrow("Try again in a minute.");
  await expect(validatePublicCrawlUrl("ftp://typo.example")).rejects.toThrow("Only HTTP and HTTPS");
});

it("explains a site that refuses the connection", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
  await expect(safeFetchHtml("https://93.184.215.14/")).rejects.toThrow("We couldn’t connect to 93.184.215.14.");
});

it("states the real number of audit checks", () => {
  expect(auditChecks).toHaveLength(14);
  expect(faqs.websiteAudit.find((f) => f.q === "What does it check?")?.a).toMatch(/^Fourteen things/);
});
