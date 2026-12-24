import { HTML_LIMIT, readLimited } from "./resources";
import * as cheerio from "cheerio";
import type { AuditCheckResult, AuditReport, BusinessProfileField, SeoIssue } from "@/lib/types";
import { validatePublicCrawlUrl } from "./ssrf";
import {
  fetchFieldData,
  fieldEvidence,
  fieldStatus,
  type FieldDataResult,
} from "./fieldData";
import {
  assessCrawlerAccess,
  assessLlmsTxt,
  assessNoJsRendering,
  readableText,
  summarizeSchema,
  type FetchedTextFile,
} from "./ai-readiness";
import { readLinkFacts } from "./crossPage";

const MAX_REDIRECTS = 4;

/** Crawler names whose robots rules apply to Google Search. */
const GOOGLE_AGENTS = new Set(["robots", "googlebot"]);
const DIRECTIVES = new Set([
  "all", "noindex", "nofollow", "none", "noarchive", "nosnippet", "notranslate", "noimageindex",
  "indexifembedded", "unavailable_after", "max-snippet", "max-image-preview", "max-video-preview",
  "index", "follow", "noodp", "noydir",
]);

/**
 * Reads every robots rule that applies to Google: meta robots and meta
 * googlebot tags, plus the X-Robots-Tag header. "none" means noindex and
 * nofollow, so it blocks indexing too. Exported for tests.
 */
export function readRobotsDirectives(
  $: cheerio.CheerioAPI,
  header: string,
): { noindex: boolean; evidence: string } {
  const found: string[] = [];
  const directives: string[] = [];
  $("meta[name]").each((_, el) => {
    const name = ($(el).attr("name") ?? "").trim().toLowerCase();
    if (!GOOGLE_AGENTS.has(name)) return;
    const content = ($(el).attr("content") ?? "").trim().toLowerCase();
    found.push(`meta ${name}="${content}"`);
    directives.push(...content.split(",").map((d) => d.trim()));
  });
  const headerText = header.trim().toLowerCase();
  if (headerText) {
    found.push(`X-Robots-Tag "${headerText}"`);
    // A header part can name a crawler first ("otherbot: noindex"); only
    // parts with no crawler, or naming Googlebot, apply to Google.
    let agent: string | null = null;
    for (const raw of headerText.split(",")) {
      let part = raw.trim();
      const m = part.match(/^([a-z0-9_-]+)\s*:\s*(.*)$/);
      if (m && !DIRECTIVES.has(m[1])) {
        agent = m[1];
        part = m[2].trim();
      }
      if (agent === null || agent === "googlebot") directives.push(part);
    }
  }
  const noindex = directives.some((d) => d === "noindex" || d === "none");
  return {
    noindex,
    evidence: found.length ? found.join("; ") : "no robots tag or X-Robots-Tag header",
  };
}

export async function safeFetchHtml(targetUrl: string): Promise<{
  finalUrl: string;
  html: string;
  statusCode: number;
  loadTimeMs: number;
  /** The X-Robots-Tag response header, which can block indexing like a meta tag. */
  robotsHeader: string;
}> {
  let currentUrl = (await validatePublicCrawlUrl(targetUrl)).toString();
  const startedAt = Date.now();

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);

    try {
      const response = await fetch(currentUrl, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "SeofonicBot/1.0 (+https://www.seofonic.com/website-health)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        },
      }).catch(() => {
        const host = new URL(currentUrl).hostname;
        throw new Error(
          controller.signal.aborted
            ? `${host} took too long to answer.`
            : `We couldn’t connect to ${host}.`,
        );
      });

      if (response.status >= 300 && response.status < 400) {
        await response.body?.cancel();
        const location = response.headers.get("location");
        if (!location) {
          throw new Error(`Redirect (${response.status}) missing Location header.`);
        }
        const nextUrl = new URL(location, currentUrl).toString();
        currentUrl = (await validatePublicCrawlUrl(nextUrl)).toString();
        continue;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
        await response.body?.cancel();
        throw new Error(`Expected HTML document, received ${contentType || "unknown content-type"}.`);
      }

      const html = await readLimited(response, HTML_LIMIT);
      return {
        finalUrl: currentUrl,
        html,
        statusCode: response.status,
        loadTimeMs: Date.now() - startedAt,
        robotsHeader: response.headers.get("x-robots-tag") ?? "",
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error("Exceeded maximum redirect hops (4).");
}

const MAX_TEXT_BYTES = 512 * 1024;

/**
 * Fetches a small text file such as /robots.txt or /llms.txt with the same
 * SSRF protection as page fetches. Returns null when the request fails.
 */
export async function safeFetchText(targetUrl: string): Promise<FetchedTextFile> {
  try {
    let currentUrl = (await validatePublicCrawlUrl(targetUrl)).toString();
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8_000);
      try {
        const response = await fetch(currentUrl, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "User-Agent": "SeofonicBot/1.0 (+https://www.seofonic.com/website-health)",
            Accept: "text/plain,text/markdown;q=0.9,*/*;q=0.5",
          },
        });
        if (response.status >= 300 && response.status < 400) {
          await response.body?.cancel();
          const location = response.headers.get("location");
          if (!location) return null;
          currentUrl = (
            await validatePublicCrawlUrl(new URL(location, currentUrl).toString())
          ).toString();
          continue;
        }
        return {
          statusCode: response.status,
          contentType: response.headers.get("content-type") ?? "",
          text: await readLimited(response, MAX_TEXT_BYTES, true),
        };
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** Fetches the page plus its robots.txt and llms.txt, then audits them together. */
export async function auditUrl(targetUrl: string) {
  const page = await safeFetchHtml(targetUrl);
  const origin = new URL(page.finalUrl).origin;
  const [robotsTxt, llmsTxt, fieldData] = await Promise.all([
    safeFetchText(origin + "/robots.txt"),
    safeFetchText(origin + "/llms.txt"),
    fetchFieldData(page.finalUrl),
  ]);
  return {
    page,
    ...analyzeHtmlForAudit({
      url: page.finalUrl,
      ...page,
      robotsTxt,
      llmsTxt,
      fieldData,
    }),
  };
}

export function analyzeHtmlForAudit(params: {
  url: string;
  html: string;
  statusCode: number;
  loadTimeMs: number;
  /** The X-Robots-Tag response header, when the page was fetched. */
  robotsHeader?: string;
  /** Real-visitor speed data from Google, when it was looked up. */
  fieldData?: FieldDataResult;
  /** Omitted when the caller did not fetch it; the check is then "unknown". */
  robotsTxt?: FetchedTextFile;
  llmsTxt?: FetchedTextFile;
  /**
   * The HTML as the server sent it, when `html` is the page after a browser
   * ran its JavaScript. The "readable without JavaScript" check then reads
   * this raw HTML, because AI crawlers don't run JavaScript; every other
   * check reads the rendered page, as Google does.
   */
  rawHtml?: string;
  rawAssessment?: ReturnType<typeof assessNoJsRendering>;
}): { report: AuditReport; extractedProfile: BusinessProfileField[] } {
  const { url, html, statusCode, loadTimeMs } = params;
  const field: FieldDataResult = params.fieldData ?? { status: "not_configured" };
  const speedStatus = fieldStatus(field);
  const $ = cheerio.load(html);
  const parsedUrl = new URL(url);

  const title = $("title").first().text().trim();
  const metaDescription = $('meta[name="description"]').attr("content")?.trim() ?? "";
  const canonical = $('link[rel="canonical"]').attr("href")?.trim() ?? null;
  const robots = readRobotsDirectives($, params.robotsHeader ?? "");
  const viewport = $('meta[name="viewport"]').attr("content")?.trim() ?? "";
  const h1Count = $("h1").length;
  const h2Count = $("h2").length;

  // Count only text a reader sees: script and style contents are excluded.
  const rendered = params.rawAssessment !== undefined || params.rawHtml !== undefined;
  const raw = params.rawAssessment ?? assessNoJsRendering(params.rawHtml !== undefined ? cheerio.load(params.rawHtml) : $);
  const noJs = rendered
    ? { ...raw, evidence: raw.evidence + " Seofonic read the rest of this page with a browser that runs JavaScript." }
    : raw;
  const wordCount = rendered ? assessNoJsRendering($).words : noJs.words;

  const images = $("img");
  const imagesTotal = images.length;
  let imagesMissingAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (!alt || alt.trim().length === 0) imagesMissingAlt += 1;
  });

  let internalLinks = 0;
  let externalLinks = 0;
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")?.trim() ?? "";
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
    try {
      const resolved = new URL(href, parsedUrl.origin);
      if (resolved.hostname === parsedUrl.hostname) internalLinks += 1;
      else externalLinks += 1;
    } catch {
      // ignore malformed href
    }
  });

  const schema = summarizeSchema($);
  const hasSchema = schema.blocks > schema.invalidBlocks;
  const crawlers =
    params.robotsTxt === undefined
      ? { status: "unknown" as const, evidence: "robots.txt was not fetched for this check.", blockedSearch: [], blockedTraining: [] }
      : assessCrawlerAccess(params.robotsTxt, parsedUrl.pathname || "/");
  const llms =
    params.llmsTxt === undefined
      ? { status: "unknown" as const, evidence: "llms.txt was not fetched for this check." }
      : assessLlmsTxt(params.llmsTxt);
  const isHttps = parsedUrl.protocol === "https:";
  const isIndexable = statusCode >= 200 && statusCode < 300 && !robots.noindex;

  const checks: AuditCheckResult[] = [
    {
      id: "chk-https",
      label: "HTTPS enforced",
      category: "security",
      status: isHttps ? "pass" : "fail",
      weight: 10,
      evidence: isHttps ? `Served over HTTPS (${parsedUrl.origin})` : "Site is not using HTTPS",
    },
    {
      id: "chk-indexable",
      label: "HTTP 2xx & indexable robots directive",
      category: "indexability",
      status: isIndexable ? "pass" : "fail",
      weight: 18,
      evidence: `HTTP ${statusCode}; ${robots.evidence}`,
    },
    {
      id: "chk-title",
      label: "Page title length (25–68 characters)",
      category: "metadata",
      status: title.length >= 25 && title.length <= 68 ? "pass" : "fail",
      weight: 14,
      evidence: title ? `"${title}" (${title.length} chars)` : "Missing <title> tag",
    },
    {
      id: "chk-meta-desc",
      label: "Description length (60–165 characters)",
      category: "metadata",
      status: metaDescription.length >= 60 && metaDescription.length <= 165 ? "pass" : "fail",
      weight: 12,
      evidence: metaDescription
        ? `${metaDescription.length} chars`
        : "Missing <meta name=\"description\">",
    },
    {
      id: "chk-canonical",
      label: "Canonical tag declared",
      category: "indexability",
      status: canonical ? "pass" : "fail",
      weight: 10,
      evidence: canonical ? canonical : "No <link rel=\"canonical\"> found",
    },
    {
      id: "chk-h1",
      label: "Single primary H1 heading",
      category: "structure",
      status: h1Count === 1 ? "pass" : "fail",
      weight: 10,
      evidence: `Found ${h1Count} <h1> and ${h2Count} <h2> tags`,
    },
    {
      id: "chk-viewport",
      label: "Mobile viewport configured",
      category: "structure",
      status: viewport.includes("width=device-width") ? "pass" : "fail",
      weight: 8,
      evidence: viewport ? viewport : "Missing mobile viewport meta tag",
    },
    {
      id: "chk-alt",
      label: "Image alt attributes coverage",
      category: "structure",
      status: imagesTotal === 0 || imagesMissingAlt === 0 ? "pass" : "fail",
      weight: 8,
      evidence:
        imagesTotal === 0
          ? "No <img> elements on page"
          : `${imagesTotal - imagesMissingAlt}/${imagesTotal} images have alt text`,
    },
    {
      id: "chk-schema",
      label: "Structured data (JSON-LD)",
      category: "metadata",
      status: hasSchema && !schema.invalidBlocks ? "pass" : "fail",
      weight: 10,
      evidence: !schema.blocks
        ? "No JSON-LD structured data detected"
        : `${schema.blocks} JSON-LD block(s)` +
          (schema.invalidBlocks ? `, ${schema.invalidBlocks} not valid JSON` : "") +
          (schema.types.length ? `; types: ${schema.types.join(", ")}` : "; no @type found"),
    },
    {
      id: "chk-ai-crawlers",
      label: "AI search crawlers allowed in robots.txt",
      category: "ai",
      status: crawlers.status,
      weight: 12,
      evidence: crawlers.evidence,
    },
    {
      id: "chk-ai-nojs",
      label: "Content readable without JavaScript",
      category: "ai",
      status: noJs.status,
      weight: 12,
      evidence: noJs.evidence,
    },
    {
      id: "chk-ai-entity",
      label: "Organization schema for AI entity matching",
      category: "ai",
      status: schema.entityType ? "pass" : "fail",
      weight: 8,
      evidence: schema.entityType
        ? `${schema.entityType} declared` +
          (schema.entityHasSameAs ? " with sameAs profile links." : " without sameAs profile links.")
        : "No Organization, LocalBusiness or Person entity in JSON-LD.",
    },
    {
      id: "chk-ai-llms",
      label: "llms.txt file",
      category: "ai",
      status: llms.status,
      weight: 3,
      evidence: llms.evidence,
    },
    {
      id: "chk-cwv",
      label: "Real-visitor speed (Core Web Vitals)",
      category: "structure",
      status: speedStatus,
      // Unscored when Google publishes no data, so it can't lower the score.
      weight: speedStatus === "unknown" ? 0 : 10,
      evidence: fieldEvidence(field),
    },
  ];

  // Transparent weighted health score: unknown checks excluded from denominator, never treated as passed
  const knownChecks = checks.filter((c) => c.status !== "unknown");
  const totalWeight = knownChecks.reduce((sum, c) => sum + c.weight, 0);
  const earnedWeight = knownChecks
    .filter((c) => c.status === "pass")
    .reduce((sum, c) => sum + c.weight, 0);
  const healthScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  const issues: SeoIssue[] = [];
  if (!isIndexable) {
    issues.push({
      id: "iss-indexability",
      url,
      title: "Page blocked from indexing or non-200 status",
      category: "indexability",
      severity: "critical",
      evidence: `HTTP ${statusCode}; ${robots.evidence}`,
      fix: "Ensure HTTP 200 response and remove noindex directive on canonical landing pages.",
      effort: "low",
      status: "open",
    });
  }
  if (title.length < 25 || title.length > 68) {
    issues.push({
      id: "iss-title",
      url,
      title: title ? "Title tag outside optimal length (25–68 chars)" : "Missing <title> tag",
      category: "metadata",
      severity: "high",
      evidence: title ? `"${title}" (${title.length} chars)` : "Empty <title>",
      fix: "Name the service or topic in a distinct page title. This check accepts 25–68 characters.",
      effort: "low",
      status: "open",
    });
  }
  if (metaDescription.length < 60 || metaDescription.length > 165) {
    issues.push({
      id: "iss-meta-desc",
      url,
      title: metaDescription
        ? "Meta description outside optimal length (60–165 chars)"
        : "Missing meta description",
      category: "metadata",
      severity: "medium",
      evidence: metaDescription ? `${metaDescription.length} chars` : "No meta description tag",
      fix: "Summarize what visitors can do on this page in 60–165 characters.",
      effort: "low",
      status: "open",
    });
  }
  if (!canonical) {
    issues.push({
      id: "iss-canonical",
      url,
      title: "Missing self-referencing canonical tag",
      category: "indexability",
      severity: "high",
      evidence: "No <link rel=\"canonical\"> element in <head>",
      fix: `Add <link rel="canonical" href="${url}" /> to prevent duplicate parameter indexing.`,
      effort: "low",
      status: "open",
    });
  }
  if (h1Count !== 1) {
    issues.push({
      id: "iss-h1",
      url,
      title: h1Count === 0 ? "Missing H1 heading" : `Multiple H1 headings detected (${h1Count})`,
      category: "structure",
      severity: "medium",
      evidence: `Found ${h1Count} <h1> tags`,
      fix: "Use exactly one descriptive H1 per page and nest supporting sections under H2/H3.",
      effort: "low",
      status: "open",
    });
  }
  if (imagesMissingAlt > 0) {
    issues.push({
      id: "iss-alt",
      url,
      title: `${imagesMissingAlt} ${imagesMissingAlt===1?"image":"images"} with missing or empty alt text`,
      category: "structure",
      severity: "medium",
      evidence: `${imagesMissingAlt} of ${imagesTotal} <img> elements lack descriptive alt text`,
      fix: "Describe the meaning of informative images. Leave alt text empty for decorative images.",
      effort: "low",
      status: "open",
    });
  }
  if (!isHttps) {
    issues.push({
      id: "iss-https",
      url,
      title: "Page is not served over HTTPS",
      category: "security",
      severity: "high",
      evidence: `Address uses ${parsedUrl.protocol.replace(":", "")}`,
      fix: "Serve the page over HTTPS and redirect the http address to it.",
      effort: "medium",
      status: "open",
    });
  }
  if (!viewport.includes("width=device-width")) {
    issues.push({
      id: "iss-viewport",
      url,
      title: viewport ? "Mobile viewport doesn't use the device width" : "Missing mobile viewport tag",
      category: "structure",
      severity: "medium",
      evidence: viewport ? `viewport="${viewport}"` : "No <meta name=\"viewport\"> element in <head>",
      fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> so phones show the page at the right size.',
      effort: "low",
      status: "open",
    });
  }
  if (speedStatus === "fail") {
    issues.push({
      id: "iss-cwv",
      url,
      title: "Real visitors find this page slow on phones",
      category: "structure",
      severity: "high",
      evidence: fieldEvidence(field),
      fix: "Start with the measure marked poor or needs improvement: shrink and preload the main image for slow loading, cut heavy scripts for slow taps, and reserve space for images and ads for layout shift.",
      effort: "high",
      status: "open",
    });
  }
  if (!hasSchema) {
    issues.push({
      id: "iss-schema",
      url,
      title: "No JSON-LD structured data found",
      category: "metadata",
      severity: "low",
      evidence: "0 <script type=\"application/ld+json\"> blocks detected",
      fix: "Add JSON-LD that matches the visible content, such as Article on a blog post.",
      effort: "medium",
      status: "open",
    });
  }

  if (crawlers.status === "fail") {
    issues.push({
      id: "iss-ai-crawlers",
      url,
      title: "robots.txt blocks AI search crawlers",
      category: "ai",
      severity: "critical",
      evidence: crawlers.evidence,
      fix: `Allow ${crawlers.blockedSearch.join(", ")} in robots.txt. These crawlers fetch pages for AI answers and citations. You can still block training-only crawlers such as GPTBot or Google-Extended.`,
      effort: "low",
      status: "open",
    });
  }
  if (noJs.status === "fail") {
    issues.push({
      id: "iss-ai-nojs",
      url,
      title: "Page content needs JavaScript to appear",
      category: "ai",
      severity: "high",
      evidence: noJs.evidence,
      fix: "Render the main heading and copy on the server (SSR or static HTML). Most AI crawlers read the raw HTML and do not run JavaScript.",
      effort: "high",
      status: "open",
    });
  }
  if (!schema.entityType) {
    issues.push({
      id: "iss-ai-entity",
      url,
      title: "No Organization schema to identify the business",
      category: "ai",
      severity: "medium",
      evidence: schema.types.length ? `JSON-LD types: ${schema.types.join(", ")}` : "No JSON-LD entity found",
      fix: "Add Organization (or LocalBusiness) JSON-LD with name, url, logo and sameAs links to your official profiles, matching what the page shows.",
      effort: "low",
      status: "open",
    });
  } else if (!schema.entityHasSameAs) {
    issues.push({
      id: "iss-ai-sameas",
      url,
      title: `${schema.entityType} schema has no sameAs links`,
      category: "ai",
      severity: "low",
      evidence: `${schema.entityType} declared without sameAs`,
      fix: "Add sameAs links to your official profiles (LinkedIn, Google Business Profile, Wikipedia, Crunchbase) so assistants can match the brand.",
      effort: "low",
      status: "open",
    });
  }
  if (llms.status === "fail") {
    issues.push({
      id: "iss-ai-llms",
      url,
      title: "No llms.txt file",
      category: "ai",
      severity: "low",
      evidence: llms.evidence,
      fix: "Optionally publish /llms.txt: a Markdown file with an H1 site name, a one-line summary and links to your key pages. Few AI engines confirm they read it, so treat it as low priority.",
      effort: "low",
      status: "open",
    });
  }

  const firstH1 = $("h1").first().text().trim();
  const ogSiteName = $('meta[property="og:site_name"]').attr("content")?.trim();

  // Only what the page itself says. A detail the page doesn't give stays
  // empty and "assumed", so the workspace asks for it instead of guessing.
  const lang = $("html").attr("lang")?.trim() ?? "";
  const extractedProfile: BusinessProfileField[] = [
    {
      key: "brand_name",
      label: "Brand / Organization",
      value: ogSiteName || parsedUrl.hostname.replace(/^www\./, ""),
      status: ogSiteName ? "verified" : "assumed",
      evidenceUrl: url,
    },
    {
      key: "positioning",
      label: "Core Positioning",
      value: firstH1 || title || "",
      status: firstH1 || title ? "verified" : "assumed",
      evidenceUrl: firstH1 || title ? url : null,
    },
    {
      key: "offerings",
      label: "Primary Value Proposition",
      value: metaDescription || "",
      status: metaDescription ? "verified" : "assumed",
      evidenceUrl: metaDescription ? url : null,
    },
    {
      key: "geography",
      label: "Target Geography & Locale",
      value: lang,
      status: "assumed",
      evidenceUrl: lang ? url : null,
    },
    {
      key: "conversion_goal",
      label: "Primary Conversion Goal",
      value: "",
      status: "assumed",
      evidenceUrl: null,
    },
  ];

  return {
    report: {
      id: `aud-${Date.now()}`,
      url,
      crawledAt: new Date().toISOString(),
      pagesCrawled: 1,
      healthScore,
      knownChecksCount: knownChecks.length,
      unknownChecksCount: checks.length - knownChecks.length,
      checks,
      issues,
      ...(rendered ? { rendered: true } : {}),
      linkFacts: readLinkFacts($, url, statusCode),
      signals: {
        blockedSearchCrawlers: crawlers.blockedSearch,
        blockedTrainingCrawlers: crawlers.blockedTraining,
        robotsChecked: crawlers.status !== "unknown",
        readableWithoutJs: noJs.status === "pass",
        readableWords: noJs.words,
        h1: $("h1").first().text().replace(/\s+/g, " ").trim(),
        headings: $("h1, h2, h3")
          .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
          .get()
          .filter(Boolean)
          .slice(0, 60),
        schemaTypes: schema.types,
        entityType: schema.entityType,
        entityHasSameAs: schema.entityHasSameAs,
        llmsTxt: llms.status,
        noindex: robots.noindex,
        fieldData: field.status === "ok" ? field.data : null,
        fieldDataStatus: field.status,
        // Kept short: used only to check that AI drafts add no new facts.
        text: readableText($).slice(0, 4000),
      },
      pageSummary: {
        title,
        metaDescription,
        canonical,
        h1Count,
        h2Count,
        wordCount,
        imagesTotal,
        imagesMissingAlt,
        internalLinks,
        externalLinks,
        hasSchema,
        https: isHttps,
        loadTimeMs,
      },
    },
    extractedProfile,
  };
}
