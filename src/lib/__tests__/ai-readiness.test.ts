import { describe, expect, it } from "vitest";
import * as cheerio from "cheerio";
import {
  assessCrawlerAccess,
  assessLlmsTxt,
  assessNoJsRendering,
  parseRobotsTxt,
  robotsAllows,
  summarizeSchema,
} from "@/lib/crawler/ai-readiness";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";

const file = (text: string, statusCode = 200, contentType = "text/plain") => ({
  statusCode,
  contentType,
  text,
});

describe("robots.txt rules", () => {
  it("uses the crawler's own group, falls back to *, and lets the longest rule win", () => {
    const groups = parseRobotsTxt(`
      User-agent: *
      Disallow: /private
      # comment
      User-agent: GPTBot
      User-agent: CCBot
      Disallow: /

      User-agent: PerplexityBot
      Disallow: /
      Allow: /$
    `);
    expect(robotsAllows(groups, "Googlebot", "/")).toBe(true);
    expect(robotsAllows(groups, "Googlebot", "/private/x")).toBe(false);
    expect(robotsAllows(groups, "gptbot", "/")).toBe(false);
    expect(robotsAllows(groups, "CCBot", "/about")).toBe(false);
    expect(robotsAllows(groups, "PerplexityBot", "/")).toBe(true);
    expect(robotsAllows(groups, "PerplexityBot", "/about")).toBe(false);
  });

  it("fails only when search crawlers are blocked and reports training blocks separately", () => {
    const training = assessCrawlerAccess(file("User-agent: GPTBot\nDisallow: /"));
    expect(training.status).toBe("pass");
    expect(training.blockedTraining).toEqual(["GPTBot"]);
    const search = assessCrawlerAccess(file("User-agent: *\nDisallow: /"));
    expect(search.status).toBe("fail");
    expect(search.blockedSearch).toContain("OAI-SearchBot");
    expect(assessCrawlerAccess(file("", 404)).status).toBe("pass");
    expect(assessCrawlerAccess(file("", 503)).status).toBe("unknown");
    expect(assessCrawlerAccess(null).status).toBe("unknown");
  });
});

describe("llms.txt", () => {
  it("accepts Markdown with a title and rejects missing files and HTML fallbacks", () => {
    expect(assessLlmsTxt(file("# Example\n> Summary\n- [Pricing](https://example.com/pricing)")).status).toBe("pass");
    expect(assessLlmsTxt(file("", 404)).status).toBe("fail");
    expect(assessLlmsTxt(file("<!doctype html><html></html>", 200, "text/html")).status).toBe("fail");
    expect(assessLlmsTxt(null).status).toBe("unknown");
  });
});

describe("rendering without JavaScript", () => {
  it("fails an empty single-page app shell and passes server-rendered copy", () => {
    const shell = cheerio.load(
      '<body><div id="root"></div><script>window.app = "lots of words here"</script></body>',
    );
    expect(assessNoJsRendering(shell).status).toBe("fail");
    const page = cheerio.load(
      `<body><h1>Plumber in Leeds</h1><p>${"We fix leaks and boilers quickly. ".repeat(20)}</p></body>`,
    );
    expect(assessNoJsRendering(page).status).toBe("pass");
  });
});

describe("schema entities", () => {
  it("finds entities inside @graph and flags invalid JSON", () => {
    const $ = cheerio.load(`
      <script type="application/ld+json">{"@graph":[{"@type":"WebSite"},{"@type":["Plumber","LocalBusiness"],"sameAs":["https://x.com/a"]}]}</script>
      <script type="application/ld+json">{not json</script>`);
    const s = summarizeSchema($);
    expect(s.types).toEqual(["LocalBusiness", "Plumber", "WebSite"]);
    expect(s.entityType).not.toBeNull();
    expect(s.entityHasSameAs).toBe(true);
    expect(s.invalidBlocks).toBe(1);
  });
});

it("adds a critical issue when robots.txt blocks AI search crawlers", () => {
  const { report } = analyzeHtmlForAudit({
    url: "https://example.com/",
    html: "<html><body><h1>Hi</h1></body></html>",
    statusCode: 200,
    loadTimeMs: 50,
    robotsTxt: file("User-agent: OAI-SearchBot\nDisallow: /"),
    llmsTxt: file("", 404),
  });
  const ids = report.issues.map((i) => i.id);
  expect(ids).toEqual(expect.arrayContaining(["iss-ai-crawlers", "iss-ai-nojs", "iss-ai-entity", "iss-ai-llms"]));
  expect(report.checks.find((c) => c.id === "chk-ai-crawlers")?.status).toBe("fail");
});
