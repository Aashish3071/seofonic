export type PlanTier = "free" | "starter" | "growth" | "agency";

export type AgentMode = "advisory" | "supervised" | "autonomous";

export type ArticleState =
  | "discovered"
  | "researched"
  | "drafting"
  | "QA"
  | "pending approval"
  | "scheduled"
  | "published"
  | "failed"
  | "archived";

export type TaskLifecycleState =
  | "discovered"
  | "analyzed"
  | "awaiting_approval"
  | "queued"
  | "executed_verified"
  | "monitoring"
  | "rejected"
  | "failed_retry"
  | "cancelled"
  | "rollback";

export type IssueSeverity = "critical" | "high" | "medium" | "low";

export interface AuditCheckResult {
  id: string;
  label: string;
  category: "indexability" | "metadata" | "structure" | "links" | "security" | "ai";
  status: "pass" | "fail" | "unknown";
  weight: number;
  evidence: string;
}

export interface SeoIssue {
  id: string;
  url: string;
  title: string;
  category: AuditCheckResult["category"];
  severity: IssueSeverity;
  evidence: string;
  fix: string;
  effort: "low" | "medium" | "high";
  status: "open" | "in_progress" | "resolved";
}

export interface AuditReport {
  id: string;
  url: string;
  crawledAt: string;
  pagesCrawled: number;
  healthScore: number;
  knownChecksCount: number;
  unknownChecksCount: number;
  checks: AuditCheckResult[];
  issues: SeoIssue[];
  /** Raw facts read on the page, used by the analysis engine. Older reports lack it. */
  signals?: PageSignals;
  pageSummary: {
    title: string;
    metaDescription: string;
    canonical: string | null;
    h1Count: number;
    h2Count: number;
    wordCount: number;
    imagesTotal: number;
    imagesMissingAlt: number;
    internalLinks: number;
    externalLinks: number;
    hasSchema: boolean;
    https: boolean;
    loadTimeMs: number;
  };
}

export interface PageSignals {
  blockedSearchCrawlers: string[];
  blockedTrainingCrawlers: string[];
  /** False when robots.txt couldn't be read, so crawler access is unknown. */
  robotsChecked: boolean;
  readableWithoutJs: boolean;
  readableWords: number;
  h1: string;
  headings: string[];
  schemaTypes: string[];
  entityType: string | null;
  entityHasSameAs: boolean;
  llmsTxt: "pass" | "fail" | "unknown";
  noindex: boolean;
  fieldData: import("./crawler/fieldData").FieldData | null;
  fieldDataStatus: "ok" | "no_data" | "not_configured" | "error";
  /** The page's readable text, cut to 4,000 characters. */
  text: string;
}

export interface BusinessProfileField {
  key: string;
  label: string;
  value: string;
  status: "verified" | "assumed";
  evidenceUrl: string | null;
}

export interface KeywordRecord {
  id: string;
  keyword: string;
  avgMonthlySearches: number | null;
  advertiserCompetition: "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";
  organicDifficultyEstimate: number | null;
  tailType: "short-tail" | "mid-tail" | "long-tail";
  intent: "informational" | "commercial" | "transactional" | "navigational";
  branded: boolean;
  cluster: string;
  mappedUrl: string | null;
  currentGscPosition: number | null;
  opportunityScore: number;
  confidence: "high" | "medium" | "reduced";
  source: "google_ads_explorer" | "google_ads_keyword_planner" | "gsc" | "seed_analysis";
  /** Typical top-of-page bid range in the account currency, from Keyword Planner. */
  bidLow?: number | null;
  bidHigh?: number | null;
  refreshedAt: string;
}

export interface CompetitorGap {
  id: string;
  domain: string;
  type: "business" | "serp";
  overlapPercent: number;
  topicGapCount: number;
  topMissingTopics: string[];
  observableSchema: string[];
}

export interface QaBreakdown {
  /** Not measured yet (null): see notMeasured for why. Older drafts may hold a number. */
  factualEvidence: number | null; // 25%
  intent: number | null; // 20%
  originality: number | null; // 20%
  relevance: number; // 15%
  /** Flesch reading ease; null when the draft is too short to measure. */
  readability: number | null; // 10%
  onPageSeo: number; // 10%
  /** Weighted average of the measured parts only. */
  weightedScore: number;
  /** Share of the rubric that was measured, in percent. Missing on older drafts. */
  measuredWeight?: number;
  notMeasured?: Partial<Record<"factualEvidence" | "intent" | "originality", string>>;
  passed: boolean;
  hardFailures: string[];
  ymylReviewRequired: boolean;
}

export interface ArticleRecord {
  id: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  slug: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  intent: KeywordRecord["intent"];
  state: ArticleState;
  wordCount: number;
  scheduledDate: string | null;
  wordpressPostId: number | null;
  wordpressStatus: "none" | "draft" | "scheduled" | "publish";
  qa: QaBreakdown;
  sources: string[];
  bodyMarkdown: string;
  updatedAt: string;
}

export interface SeoTaskRecord {
  id: string;
  title: string;
  category: "technical" | "content" | "internal_links" | "refresh" | "metadata";
  lifecycle: TaskLifecycleState;
  evidence: string;
  expectedBenefit: string;
  effort: "low" | "medium" | "high";
  riskLevel: "low" | "high";
  requiresApproval: boolean;
  targetUrl: string | null;
  createdAt: string;
  /** Who is fixing it: a name, a role or "You". */
  owner?: string;
  /** Date to fix it by, as YYYY-MM-DD. */
  dueDate?: string;
  /** The audit finding this task came from, when it came from one. */
  sourceIssueId?: string;
  severity?: IssueSeverity;
  /** What to change, from the audit. */
  fix?: string;
  /** When a later check last confirmed the state of this task. */
  checkedAt?: string;
}

export interface GscMetricRow {
  date: string;
  query: string;
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  branded: boolean;
}

export interface OptimizationRecommendation {
  id: string;
  triggerType:
    | "high_impressions_low_ctr"
    | "striking_distance_11_20"
    | "sustained_decay"
    | "cannibalization"
    | "unindexed_page";
  page: string;
  query: string | null;
  evidence: string;
  recommendedAction: string;
  confidence: "high" | "medium";
  cooldownUntil: string;
}

export interface IntegrationStatus {
  id: "google_ads" | "search_console" | "wordpress" | "ga4" | "llm_gateway";
  name: string;
  connected: boolean;
  accessLevel: string;
  lastSyncedAt: string | null;
  quotaUsedToday?: number;
  quotaDailyLimit?: number;
}

/** The latest whole-site check: the home page first, then the other pages read. */
export interface SiteCheck {
  checkedAt: string;
  startUrl: string;
  /** The sitemap the page list came from, or null when only links were followed. */
  sitemap: string | null;
  /** Pages found on the site, including the home page. */
  found: number;
  /** The most pages one check reads. */
  limit: number;
  pages: AuditReport[];
  /** Pages found but not read, each with the reason. */
  skipped: { url: string; reason: string }[];
}

/** Per-website Search Console settings. The service account itself is set on the server. */
export interface SearchConsoleSettings {
  /** "sc-domain:example.com" or "https://www.example.com/". Must be this website's. */
  property: string;
  /** The last access check, so the Connections page can say how it went. */
  checkedAt?: string;
  ok?: boolean;
  message?: string;
}

export interface WorkspaceState {
  /** The latest whole-site check. Older workspaces lack it until the next check. */
  siteCheck?: SiteCheck;
  searchConsole?: SearchConsoleSettings;
  scans?: import("./visibility").Scan[];
  /** The latest run of the analysis engine. */
  analysis?: import("./engine/run").Analysis;
  /** AI answers sampled outside the ChatGPT scans (for example Gemini). */
  aiAnswers?: import("./engine/model").AiAnswer[];
  /** Business listing checks the user confirmed. */
  listings?: import("./engine/model").ListingCheck[];
  organizationName: string;
  websiteDomain: string;
  marketLocale: string;
  plan: PlanTier;
  agentMode: AgentMode;
  monthlyArticlesUsed: number;
  monthlyArticlesLimit: number;
  businessProfile: BusinessProfileField[];
  latestAudit: AuditReport;
  keywords: KeywordRecord[];
  competitors: CompetitorGap[];
  articles: ArticleRecord[];
  tasks: SeoTaskRecord[];
  gscMetrics: GscMetricRow[];
  recommendations: OptimizationRecommendation[];
  integrations: IntegrationStatus[];
}
