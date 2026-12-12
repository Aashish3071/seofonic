import fs from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { evaluateArticleQa } from "@/lib/content/qa";
import { classifyIntent, classifyTailType, computeOpportunityScore } from "@/lib/keywords/engine";
import type { KeywordRecord, WorkspaceState } from "@/lib/types";

// Hosted demos use temporary storage. The deployed application directory is read-only.
const DATA_DIR = path.join(process.env.VERCEL ? tmpdir() : process.cwd(), ".stratarank-data");
const WORKSPACE_FILE = path.join(DATA_DIR, "workspace.json");

function buildSeedKeyword(params: {
  id: string;
  keyword: string;
  avgMonthlySearches: number | null;
  advertiserCompetition: KeywordRecord["advertiserCompetition"];
  organicDifficultyEstimate: number | null;
  businessRelevance: number;
  branded: boolean;
  cluster: string;
  mappedUrl: string | null;
  currentGscPosition: number | null;
  source: KeywordRecord["source"];
}): KeywordRecord {
  const intent = classifyIntent(params.keyword);
  const tailType = classifyTailType(params.keyword);
  const { score, confidence } = computeOpportunityScore({
    avgMonthlySearches: params.avgMonthlySearches,
    businessRelevance: params.businessRelevance,
    intent,
    organicDifficultyEstimate: params.organicDifficultyEstimate,
    hasExistingPage: Boolean(params.mappedUrl),
  });

  return {
    id: params.id,
    keyword: params.keyword,
    avgMonthlySearches: params.avgMonthlySearches,
    advertiserCompetition: params.advertiserCompetition,
    organicDifficultyEstimate: params.organicDifficultyEstimate,
    tailType,
    intent,
    branded: params.branded,
    cluster: params.cluster,
    mappedUrl: params.mappedUrl,
    currentGscPosition: params.currentGscPosition,
    opportunityScore: score,
    confidence,
    source: params.source,
    refreshedAt: "2026-12-11T10:00:00.000Z",
  };
}

export function createInitialWorkspaceState(): WorkspaceState {
  const article1Body = `# How B2B SaaS Teams Automate Technical SEO Without Losing Editorial Control

Search engines increasingly reward sites with clean indexability, accurate structured data, and first-hand product evidence. Yet most small SaaS teams rely on fragmented spreadsheets and generic AI writers that fabricate claims.

## Why Supervised SEO Automation Beats Generic AI Content

Unlike one-click article spinners, a supervised SEO workflow separates deterministic crawling from strategic planning and independent quality assurance. Every recommendation links back to observed HTML evidence or verified Search Console metrics.

## Core Pillars of an Evidence-Backed SEO Pipeline

### 1. Continuous Technical Crawl & Indexability Checks
A lightweight crawler verifies HTTP status codes, canonical tags, heading hierarchy, and JSON-LD schema. Unknown checks—such as field Core Web Vitals when CrUX data is unavailable—are flagged transparently rather than treated as passed.

### 2. Verified Demand & Opportunity Scoring
Keyword discovery combines Google Ads KeywordPlanIdeaService search volume with organic difficulty estimates, intent classification, and existing page coverage. Advertiser competition is never substituted for organic ranking difficulty.

### 3. Independent QA Gate (85/100 Threshold)
Before any draft enters the publishing queue, an independent QA pass evaluates factual evidence (25%), search intent alignment (20%), originality (20%), business relevance (15%), readability (10%), and on-page SEO (10%). Drafts without traceable sources are automatically blocked.

## Connecting Publishing With Search Console Feedback
Once approved and published via idempotent WordPress REST calls, Search Console performance data tracks impressions, clicks, CTR, and position shifts over equivalent periods to trigger targeted metadata or content refreshes.`;

  const article2Body = `# WordPress REST API Publishing Checklist for SEO Teams

Publishing content reliably at scale requires idempotency keys, pre-write version snapshots, and read-back verification so retries never create duplicate posts.

## Pre-Flight Checks Before Publishing
Verify canonical URLs, Yoast/Rank Math metadata fields, and image alt attributes before sending the POST request.

## Handling Concurrent Edits and Rollback
Always compare remote post modified timestamps before updating an existing post, and retain a local snapshot so rollbacks restore the exact prior state.`;

  const article1Qa = evaluateArticleQa({
    title: "How B2B SaaS Teams Automate Technical SEO Without Losing Editorial Control",
    seoTitle: "B2B SaaS SEO Automation: Evidence-Backed Workflow Guide",
    metaDescription:
      "Learn how B2B SaaS teams combine technical audits, verified keyword data, and an 85/100 QA gate to publish high-performing SEO content safely.",
    primaryKeyword: "b2b saas seo automation",
    bodyMarkdown: article1Body,
    sources: [
      "https://developers.google.com/search/docs/fundamentals/creating-helpful-content",
      "https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls",
      "https://wordpress.org/documentation/article/rest-api-handbook/",
    ],
  });

  const article2Qa = evaluateArticleQa({
    title: "WordPress REST API Publishing Checklist for SEO Teams",
    seoTitle: "WordPress REST API SEO Publishing Checklist",
    metaDescription:
      "A practical checklist for idempotent WordPress REST API publishing, Yoast metadata validation, and safe content rollbacks.",
    primaryKeyword: "wordpress rest api seo publishing",
    bodyMarkdown: article2Body,
    sources: ["https://developer.wordpress.org/rest-api/"],
  });

  return {
    organizationName: "Acme Cloud Ops",
    websiteDomain: "https://acmecloudops.example",
    marketLocale: "en-US",
    plan: "growth",
    agentMode: "supervised",
    monthlyArticlesUsed: 4,
    monthlyArticlesLimit: 12,
    businessProfile: [
      {
        key: "brand_name",
        label: "Brand / Organization",
        value: "Acme Cloud Ops",
        status: "verified",
        evidenceUrl: "https://acmecloudops.example",
      },
      {
        key: "industry",
        label: "Industry & Category",
        value: "B2B DevOps & Cloud Cost Governance SaaS",
        status: "verified",
        evidenceUrl: "https://acmecloudops.example/platform",
      },
      {
        key: "audience",
        label: "Target Audience",
        value: "VP Engineering, FinOps Leads, and Platform Teams (50–500 employees)",
        status: "verified",
        evidenceUrl: "https://acmecloudops.example/customers",
      },
      {
        key: "tone",
        label: "Brand Tone & Restrictions",
        value: "Technical, direct, evidence-backed. No exaggerated savings guarantees.",
        status: "verified",
        evidenceUrl: "https://acmecloudops.example/blog",
      },
      {
        key: "conversion_goal",
        label: "Primary Conversion Goal",
        value: "14-day self-serve sandbox trial & architecture review bookings",
        status: "assumed",
        evidenceUrl: null,
      },
    ],
    latestAudit: {
      id: "aud-seed-01",
      url: "https://acmecloudops.example",
      crawledAt: "2026-12-11T09:15:00.000Z",
      pagesCrawled: 42,
      healthScore: 81,
      knownChecksCount: 9,
      unknownChecksCount: 1,
      checks: [
        {
          id: "chk-https",
          label: "HTTPS enforced",
          category: "security",
          status: "pass",
          weight: 10,
          evidence: "Served over HTTPS with HSTS header",
        },
        {
          id: "chk-indexable",
          label: "HTTP 2xx & indexable robots directive",
          category: "indexability",
          status: "pass",
          weight: 18,
          evidence: "42/42 sampled URLs returned HTTP 200",
        },
        {
          id: "chk-title",
          label: "Title tag present (25–68 chars)",
          category: "metadata",
          status: "pass",
          weight: 14,
          evidence: "38 pages within optimal title length",
        },
        {
          id: "chk-meta-desc",
          label: "Meta description present (60–165 chars)",
          category: "metadata",
          status: "fail",
          weight: 12,
          evidence: "6 product subpages missing meta descriptions",
        },
        {
          id: "chk-canonical",
          label: "Canonical tag declared",
          category: "indexability",
          status: "pass",
          weight: 10,
          evidence: "Self-referencing canonicals verified",
        },
        {
          id: "chk-h1",
          label: "Single primary H1 heading",
          category: "structure",
          status: "pass",
          weight: 10,
          evidence: "Single H1 on all template pages",
        },
        {
          id: "chk-viewport",
          label: "Mobile viewport configured",
          category: "structure",
          status: "pass",
          weight: 8,
          evidence: "width=device-width, initial-scale=1",
        },
        {
          id: "chk-alt",
          label: "Image alt attributes coverage",
          category: "structure",
          status: "fail",
          weight: 8,
          evidence: "9 architecture diagrams missing alt attributes",
        },
        {
          id: "chk-schema",
          label: "Structured data (JSON-LD)",
          category: "metadata",
          status: "pass",
          weight: 10,
          evidence: "Organization and SoftwareApplication JSON-LD present",
        },
        {
          id: "chk-cwv",
          label: "Core Web Vitals (Field CrUX)",
          category: "structure",
          status: "unknown",
          weight: 0,
          evidence: "CrUX API not connected (excluded from score, not marked passed)",
        },
      ],
      issues: [
        {
          id: "iss-1",
          url: "https://acmecloudops.example/integrations/kubernetes",
          title: "Missing meta description on 6 integration pages",
          category: "metadata",
          severity: "high",
          evidence: "Empty <meta name=\"description\"> detected on /integrations/*",
          fix: "Add unique 140-char descriptions highlighting supported clusters and FinOps telemetry.",
          effort: "low",
          status: "open",
        },
        {
          id: "iss-2",
          url: "https://acmecloudops.example/blog/k8s-rightsizing",
          title: "9 diagram images missing alt text",
          category: "structure",
          severity: "medium",
          evidence: "<img> elements in /blog/k8s-rightsizing lack alt attribute",
          fix: "Add descriptive alt attributes for accessibility and image search indexing.",
          effort: "low",
          status: "open",
        },
        {
          id: "iss-3",
          url: "https://acmecloudops.example/pricing",
          title: "Low internal link depth from blog articles",
          category: "links",
          severity: "medium",
          evidence: "Only 2 contextual internal links point to /pricing from informational posts",
          fix: "Add contextual CTA links from top-performing FinOps guides.",
          effort: "low",
          status: "in_progress",
        },
      ],
      pageSummary: {
        title: "Acme Cloud Ops | Kubernetes & Cloud Cost Governance",
        metaDescription:
          "Cut wasted cloud spend with automated Kubernetes rightsizing and real-time FinOps guardrails for engineering teams.",
        canonical: "https://acmecloudops.example/",
        h1Count: 1,
        h2Count: 6,
        wordCount: 1180,
        imagesTotal: 14,
        imagesMissingAlt: 3,
        internalLinks: 28,
        externalLinks: 4,
        hasSchema: true,
        https: true,
        loadTimeMs: 342,
      },
    },
    keywords: [
      buildSeedKeyword({
        id: "kw-1",
        keyword: "b2b saas seo automation",
        avgMonthlySearches: 1900,
        advertiserCompetition: "MEDIUM",
        organicDifficultyEstimate: 34,
        businessRelevance: 94,
        branded: false,
        cluster: "SEO Automation",
        mappedUrl: null,
        currentGscPosition: null,
        source: "google_ads_explorer",
      }),
      buildSeedKeyword({
        id: "kw-2",
        keyword: "kubernetes cost optimization software",
        avgMonthlySearches: 2400,
        advertiserCompetition: "HIGH",
        organicDifficultyEstimate: 48,
        businessRelevance: 98,
        branded: false,
        cluster: "Kubernetes FinOps",
        mappedUrl: "https://acmecloudops.example/integrations/kubernetes",
        currentGscPosition: 14.2,
        source: "google_ads_explorer",
      }),
      buildSeedKeyword({
        id: "kw-3",
        keyword: "how to reduce aws nat gateway costs",
        avgMonthlySearches: 1300,
        advertiserCompetition: "LOW",
        organicDifficultyEstimate: 22,
        businessRelevance: 86,
        branded: false,
        cluster: "AWS Network Spend",
        mappedUrl: null,
        currentGscPosition: null,
        source: "google_ads_explorer",
      }),
      buildSeedKeyword({
        id: "kw-4",
        keyword: "finops governance checklist for engineering",
        avgMonthlySearches: 720,
        advertiserCompetition: "LOW",
        organicDifficultyEstimate: 19,
        businessRelevance: 91,
        branded: false,
        cluster: "FinOps Governance",
        mappedUrl: "https://acmecloudops.example/blog/finops-checklist",
        currentGscPosition: 11.8,
        source: "gsc",
      }),
      buildSeedKeyword({
        id: "kw-5",
        keyword: "cloud cost management pricing",
        avgMonthlySearches: 1600,
        advertiserCompetition: "HIGH",
        organicDifficultyEstimate: 54,
        businessRelevance: 88,
        branded: false,
        cluster: "Commercial Comparison",
        mappedUrl: "https://acmecloudops.example/pricing",
        currentGscPosition: 9.4,
        source: "google_ads_explorer",
      }),
    ],
    competitors: [
      {
        id: "comp-1",
        domain: "kubecost.example",
        type: "business",
        overlapPercent: 64,
        topicGapCount: 18,
        topMissingTopics: [
          "EKS Spot Instance Fallback Patterns",
          "Multi-Tenant Namespace Chargeback",
          "OpenCost vs Commercial FinOps Comparison",
        ],
        observableSchema: ["SoftwareApplication", "FAQPage", "Article"],
      },
      {
        id: "comp-2",
        domain: "finopsweekly.example",
        type: "serp",
        overlapPercent: 41,
        topicGapCount: 27,
        topMissingTopics: [
          "AWS Savings Plans Utilization Benchmarks",
          "Idle GPU Node Detection in GKE",
        ],
        observableSchema: ["Article", "BreadcrumbList"],
      },
    ],
    articles: [
      {
        id: "art-1",
        title: "How B2B SaaS Teams Automate Technical SEO Without Losing Editorial Control",
        seoTitle: "B2B SaaS SEO Automation: Evidence-Backed Workflow Guide",
        metaDescription:
          "Learn how B2B SaaS teams combine technical audits, verified keyword data, and an 85/100 QA gate to publish high-performing SEO content safely.",
        slug: "b2b-saas-seo-automation",
        primaryKeyword: "b2b saas seo automation",
        secondaryKeywords: ["supervised seo workflow", "independent content qa"],
        intent: "informational",
        state: "pending approval",
        wordCount: article1Body.split(/\s+/).length,
        scheduledDate: "2026-12-15",
        wordpressPostId: null,
        wordpressStatus: "none",
        qa: article1Qa,
        sources: [
          "https://developers.google.com/search/docs/fundamentals/creating-helpful-content",
          "https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls",
          "https://wordpress.org/documentation/article/rest-api-handbook/",
        ],
        bodyMarkdown: article1Body,
        updatedAt: "2026-12-11T11:30:00.000Z",
      },
      {
        id: "art-2",
        title: "WordPress REST API Publishing Checklist for SEO Teams",
        seoTitle: "WordPress REST API SEO Publishing Checklist",
        metaDescription:
          "A practical checklist for idempotent WordPress REST API publishing, Yoast metadata validation, and safe content rollbacks.",
        slug: "wordpress-rest-api-seo-publishing",
        primaryKeyword: "wordpress rest api seo publishing",
        secondaryKeywords: ["wordpress idempotency", "yoast rest meta"],
        intent: "commercial",
        state: "QA",
        wordCount: article2Body.split(/\s+/).length,
        scheduledDate: "2026-12-18",
        wordpressPostId: null,
        wordpressStatus: "none",
        qa: article2Qa,
        sources: ["https://developer.wordpress.org/rest-api/"],
        bodyMarkdown: article2Body,
        updatedAt: "2026-12-11T09:45:00.000Z",
      },
    ],
    tasks: [
      {
        id: "tsk-1",
        title: "Review 'B2B SaaS SEO Automation' before submission",
        category: "content",
        lifecycle: "awaiting_approval",
        evidence: `QA score ${article1Qa.weightedScore}/100 with 3 attached sources. Check each claim before approval.`,
        expectedBenefit: "Captures unmapped 'SEO Automation' cluster (1,900/mo searches)",
        effort: "low",
        riskLevel: "low",
        requiresApproval: true,
        targetUrl: "/blog/b2b-saas-seo-automation",
        createdAt: "2026-12-11T11:30:00.000Z",
      },
      {
        id: "tsk-2",
        title: "Update meta descriptions on 6 /integrations/* pages",
        category: "metadata",
        lifecycle: "awaiting_approval",
        evidence: "Audit #aud-seed-01 detected empty <meta name=\"description\">; GSC CTR is 1.1% vs 3.4% site avg",
        expectedBenefit: "Compare clicks per 1,000 impressions over the next 28 days with the previous 28 days.",
        effort: "low",
        riskLevel: "low",
        requiresApproval: true,
        targetUrl: "/integrations/kubernetes",
        createdAt: "2026-12-11T09:20:00.000Z",
      },
      {
        id: "tsk-3",
        title: "Refresh 'FinOps Governance Checklist' for striking-distance rank #11.8",
        category: "refresh",
        lifecycle: "analyzed",
        evidence: "GSC avg position 11.8 over 28 days with 4,120 impressions and 1.9% CTR",
        expectedBenefit: "Push from page 2 into top-5 SERP positions",
        effort: "medium",
        riskLevel: "low",
        requiresApproval: true,
        targetUrl: "/blog/finops-checklist",
        createdAt: "2026-12-11T08:00:00.000Z",
      },
    ],
    gscMetrics: [
      {
        date: "2026-12-10",
        query: "kubernetes cost optimization software",
        page: "/integrations/kubernetes",
        clicks: 94,
        impressions: 6820,
        ctr: 1.38,
        position: 14.2,
        branded: false,
      },
      {
        date: "2026-12-10",
        query: "finops governance checklist for engineering",
        page: "/blog/finops-checklist",
        clicks: 78,
        impressions: 4120,
        ctr: 1.89,
        position: 11.8,
        branded: false,
      },
      {
        date: "2026-12-10",
        query: "cloud cost management pricing",
        page: "/pricing",
        clicks: 162,
        impressions: 3490,
        ctr: 4.64,
        position: 9.4,
        branded: false,
      },
      {
        date: "2026-12-10",
        query: "acme cloud ops",
        page: "/",
        clicks: 410,
        impressions: 980,
        ctr: 41.84,
        position: 1.2,
        branded: true,
      },
    ],
    recommendations: [
      {
        id: "rec-1",
        triggerType: "high_impressions_low_ctr",
        page: "/integrations/kubernetes",
        query: "kubernetes cost optimization software",
        evidence: "6,820 impressions in 28d with 1.38% CTR (below 3.0% benchmark)",
        recommendedAction: "Rewrite title & meta description to lead with Kubernetes rightsizing outcomes",
        confidence: "high",
        cooldownUntil: "2026-12-25",
      },
      {
        id: "rec-2",
        triggerType: "striking_distance_11_20",
        page: "/blog/finops-checklist",
        query: "finops governance checklist for engineering",
        evidence: "Avg position 11.8 across 4,120 impressions; lacks 2026 AWS/GCP policy examples",
        recommendedAction: "Expand H2 sections with concrete IAM/budget examples and add 3 internal links",
        confidence: "high",
        cooldownUntil: "2026-12-28",
      },
    ],
    integrations: [
      {
        id: "google_ads",
        name: "Google Ads KeywordPlanIdeaService",
        connected: true,
        accessLevel: "Explorer Access (2,880 ops/day)",
        lastSyncedAt: "2026-12-11T10:00:00.000Z",
        quotaUsedToday: 42,
        quotaDailyLimit: 2880,
      },
      {
        id: "search_console",
        name: "Google Search Console",
        connected: true,
        accessLevel: "Property Owner (Read/Inspect)",
        lastSyncedAt: "2026-12-11T09:00:00.000Z",
      },
      {
        id: "llm_gateway",
        name: "AI Model Gateway",
        connected: true,
        accessLevel: "Provider-Independent (Gemini / OpenAI / Anthropic)",
        lastSyncedAt: "2026-12-11T11:30:00.000Z",
      },
      {
        id: "wordpress",
        name: "WordPress REST API",
        connected: false,
        accessLevel: "Application Password / OAuth2 (Drafts + Read-Back)",
        lastSyncedAt: null,
      },
      {
        id: "ga4",
        name: "Google Analytics 4",
        connected: false,
        accessLevel: "Conversion Attribution (Optional)",
        lastSyncedAt: null,
      },
    ],
  };
}

export async function getWorkspaceState(): Promise<WorkspaceState> {
  try {
    const raw = await fs.readFile(WORKSPACE_FILE, "utf8");
    return JSON.parse(raw) as WorkspaceState;
  } catch {
    return createInitialWorkspaceState();
  }
}

export async function saveWorkspaceState(state: WorkspaceState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(WORKSPACE_FILE, JSON.stringify(state, null, 2), "utf8");
}
