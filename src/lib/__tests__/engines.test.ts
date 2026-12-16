import { describe, expect, it } from "vitest";
import { evaluateArticleQa } from "@/lib/content/qa";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import { isPrivateOrReservedIp } from "@/lib/crawler/ssrf";
import { classifyIntent, classifyTailType, computeOpportunityScore } from "@/lib/keywords/engine";

describe("SSRF Protection", () => {
  it("blocks private, loopback, and cloud metadata IP ranges", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.4.2")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.10")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
  });

  it("allows public IPv4 addresses", () => {
    expect(isPrivateOrReservedIp("93.184.216.34")).toBe(false);
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
  });
});

describe("Deterministic Audit Scorer", () => {
  it("excludes unknown checks instead of counting them as passed", () => {
    const html = `<!doctype html>
      <html lang="en">
        <head>
          <title>StrataRank — Evidence-Backed AI SEO Platform</title>
          <meta name="description" content="Automate technical audits, keyword research, and supervised WordPress publishing with verified Search Console evidence." />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="canonical" href="https://example.com/" />
          <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Example","sameAs":["https://www.linkedin.com/company/example"]}</script>
        </head>
        <body>
          <h1>Evidence-Backed SEO</h1>
          <p>${"Plain server rendered copy that explains the service. ".repeat(12)}</p>
          <img src="/hero.png" alt="Dashboard preview" />
        </body>
      </html>`;

    const { report } = analyzeHtmlForAudit({
      url: "https://example.com/",
      html,
      statusCode: 200,
      loadTimeMs: 120,
    });

    // Core Web Vitals, robots.txt and llms.txt were not fetched.
    expect(report.unknownChecksCount).toBe(3);
    expect(report.healthScore).toBe(100);
    expect(report.issues).toHaveLength(0);
  });
});

describe("Keyword Opportunity Engine", () => {
  it("classifies tail and intent accurately and flags reduced confidence when metrics missing", () => {
    expect(classifyTailType("seo software")).toBe("short-tail");
    expect(classifyTailType("b2b seo platform")).toBe("mid-tail");
    expect(classifyTailType("best b2b saas seo automation tool")).toBe("long-tail");
    expect(classifyIntent("stratarank pricing")).toBe("transactional");
    expect(classifyIntent("best seo platform vs ahrefs")).toBe("commercial");

    const missing = computeOpportunityScore({
      avgMonthlySearches: null,
      businessRelevance: 90,
      intent: "commercial",
      organicDifficultyEstimate: null,
      hasExistingPage: false,
    });
    expect(missing.confidence).toBe("reduced");
    // No monthly searches: no score, rather than one built from the phrase's words.
    expect(missing.score).toBeNull();
  });
});

describe("Independent Content QA Gate", () => {
  it("blocks drafts with 0 sources even if body is long", () => {
    const longBody = Array.from({ length: 350 }, () => "seo").join(" ");
    const qa = evaluateArticleQa({
      title: "Test Guide",
      seoTitle: "Test Guide for SEO Teams and Workflows",
      metaDescription:
        "A detailed guide explaining how SEO teams structure technical audits, keyword clusters, and editorial calendars.",
      primaryKeyword: "seo",
      bodyMarkdown: `# Heading\n## Sub\n### Sub2\n${longBody}`,
      sources: [],
    });

    expect(qa.passed).toBe(false);
    expect(qa.hardFailures.length).toBeGreaterThan(0);
  });
});
