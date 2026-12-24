export type PlanTier = "free" | "starter" | "growth" | "agency";

export type AgentMode = "advisory" | "supervised" | "autonomous";

/** Who set the agent mode, and what the owner pre-authorized (autonomous only). */
export interface AgentSettings {
  /** Publish articles that pass every check on their date without a person's approval. */
  autoPublish: boolean;
  setBy: string;
  setAt: string;
}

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
  /** True when the page was read with a browser that ran its JavaScript. */
  rendered?: boolean;
  /** Facts the checks across pages compare. Older reports lack it. */
  linkFacts?: PageLinkFacts;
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

/**
 * What the checks across pages need from one page. The link lists are only
 * kept while a crawl runs: once the checks across pages have read them they
 * are dropped, so a saved check stays small.
 */
export interface PageLinkFacts {
  /** The HTTP status the page answered with. */
  statusCode: number;
  /** Same-site links on the page, by path ("/about"), without query strings. At most 300. */
  links?: string[];
  /** hreflang alternates in the page: language code and full address. At most 50. */
  hreflang?: { lang: string; href: string }[];
  /** A fingerprint of the page's readable text, to spot word-for-word copies. Null for short pages. */
  textHash: string | null;
}

/** One check that compares pages with each other, read from one whole-site check. */
export interface CrossPageCheck {
  id:
    | "xp-broken-links"
    | "xp-redirect-links"
    | "xp-orphans"
    | "xp-dup-titles"
    | "xp-dup-descriptions"
    | "xp-dup-content"
    | "xp-canonical-targets"
    | "xp-hreflang";
  label: string;
  /**
   * "unknown": the crawl didn't give enough to check it, and evidence says why.
   * "not_applicable": nothing on the site uses what it checks (hreflang).
   */
  status: "pass" | "fail" | "unknown" | "not_applicable";
  severity: IssueSeverity;
  /** What was found, in plain words, with what the check could and couldn't see. */
  evidence: string;
  fix: string;
  effort: "low" | "medium" | "high";
  /** How many problems were found (pages, links or groups, as the evidence says). */
  count: number;
  /** Up to 20 examples: the page the problem is about, what is wrong, and the pages involved. */
  items: { url: string; detail: string; related: string[] }[];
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
  /**
   * The page the user picked for this keyword's topic group: a checked page,
   * or null when they said no page covers it yet. Wins over mappedUrl.
   * Absent until they pick.
   */
  pageChoice?: { url: string | null; at: string };
  currentGscPosition: number | null;
  /** Null until the phrase has monthly searches, from Google or typed in. */
  opportunityScore: number | null;
  confidence: "high" | "medium" | "reduced";
  /**
   * Where the monthly searches came from. "seed_analysis" is the old name
   * for "typed in by the user, or none yet".
   */
  source: "dataforseo" | "google_ads_explorer" | "google_ads_keyword_planner" | "gsc" | "seed_analysis" | "site_crawl";
  market?: string;
  /** Typical top-of-page bid range in the account currency, from Keyword Planner. */
  bidLow?: number | null;
  bidHigh?: number | null;
  refreshedAt: string;
}

/**
 * A competitor the user named (business) or one found in search results
 * (serp), with the latest comparison of its pages against this website.
 * Everything in it was read from the competitor's public pages or a
 * licensed search source; nothing is estimated.
 */
export interface Competitor {
  id: string;
  /** Host name without www, such as "rival.com". */
  domain: string;
  /** The name to look for in AI answers. The domain when the user gave none. */
  name: string;
  /** "business": competes for the sale. "serp": competes for the click in search results. */
  type: "business" | "serp";
  /** How it got on the list: typed in by the user, or taken from a search results check. */
  source: "user" | "serp_check";
  addedAt: string;
  addedBy?: string;
  comparison?: CompetitorComparison;
}

/** Older name, kept so earlier imports still compile. */
export type CompetitorGap = Competitor;

export interface CompetitorPage {
  url: string;
  title: string;
  /** What the page is about, from its main heading or title. Empty for pages like Contact or Privacy. */
  topic: string;
  words: number;
  schemaTypes: string[];
  /** Whether one of this website's checked pages has a title or heading on the same topic. Null when none were checked. */
  covered: boolean | null;
  /** The page on this website that covers it, when one does. */
  coveredBy?: string;
}

export interface SiteStructure {
  pages: number;
  medianWords: number | null;
  /** Share of pages, in percent, with each of these. Null when no page was read. */
  withSchema: number | null;
  withMetaDescription: number | null;
  withOneH1: number | null;
  readableWithoutJs: number | null;
  medianInternalLinks: number | null;
  llmsTxt: "pass" | "fail" | "unknown";
  schemaTypes: string[];
}

export interface CompetitorComparison {
  checkedAt: string;
  status: "done" | "failed";
  /** Why the check failed, in plain words. */
  message?: string;
  startUrl?: string;
  pagesFound?: number;
  pagesSkipped?: number;
  pages: CompetitorPage[];
  /** Pages with a topic, and how many of those this website also covers. */
  topics: { theirs: number; shared: number | null };
  /** Share of their topics this website also covers, in percent. Null when nothing could be compared. */
  overlapPercent: number | null;
  them: SiteStructure;
  /** This website's figures from its own latest check, for the same measures. Null when it has none. */
  you: SiteStructure | null;
  /** Schema types on their pages and not on any checked page of this website. */
  schemaTheyHave: string[];
}

/** Who ranks in Google's top 10 for this website's saved keywords, from a licensed search source. */
export interface SerpCheck {
  checkedAt: string;
  provider: "dataforseo";
  country: string;
  keywords: string[];
  /** Keywords whose lookup failed, each with the reason. */
  failed: { keyword: string; reason: string }[];
  /** Your own best position for each keyword, null when not in the top 10. */
  you: { keyword: string; position: number | null; url: string | null }[];
  domains: {
    domain: string;
    results: { keyword: string; position: number; url: string; title: string }[];
  }[];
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
  /** The 30-day plan item this article was started from. */
  planItemId?: string;
  brief?: ArticleBrief;
  /** Saved versions, newest first, at most VERSION_LIMIT. */
  versions?: ArticleVersion[];
  /**
   * Sentences in an AI draft with a number that isn't on the user's own
   * pages or in the verified profile. Each must be checked by a person.
   */
  claimsToCheck?: string[];
  /** Who confirmed the claims to check, and when. */
  claimsCheckedBy?: { by: string; at: string };
  /** Who approved the article for publishing, and when. Cleared by any edit. */
  approval?: { by: string; at: string; /** Set when Seofonic approved it under a pre-authorization. */ auto?: true };
  /** Who wrote the current body: a person, or an AI model (named). */
  draftedBy?: string;
  /** What happened when it was published. Never set without proof. */
  publication?: PublicationRecord;
  /** The last failed publish attempt, so the page can say what went wrong. */
  publishError?: { at: string; message: string };
}

export interface ArticleBrief {
  createdAt: string;
  /** What the searcher wants, in one line. */
  searcherNeed: string;
  /** Section headings to cover, in order. Empty until written. */
  outline: string[];
  /** Related searches people use, from Search Console or the keyword list. */
  relatedSearches: string[];
  /** The user's own pages to link to, by fit. */
  internalLinks: { url: string; title: string }[];
  /** Why this article is in the plan: the evidence behind it. */
  reason: string;
  /** Written by an AI model (named), or null when built from data only. */
  aiProvider: string | null;
  /** Checks the AI parts passed before they were shown. */
  checks: string[];
  /** Why there's no outline, when there isn't one. */
  note?: string;
}

export interface ArticleVersion {
  at: string;
  by: string;
  title: string;
  seoTitle: string;
  metaDescription: string;
  bodyMarkdown: string;
  note: string;
}

export interface PublicationRecord {
  method: "webhook" | "manual" | SiteBuilder;
  /** The live address, opened and read back from the site before it's shown. */
  url: string | null;
  /** The site's own id for the post, when its webhook returned one. */
  externalId: string | null;
  /** The delivery id the site can use to ignore a repeat. */
  deliveryId: string;
  at: string;
  by: string;
  /** Set after an unpublish request the site accepted. */
  withdrawnAt?: string;
  /** Anything the user should know, such as an address that couldn't be opened yet. */
  note?: string;
}

/** Site builders Seofonic can publish to directly, with sign-in details the user gives. */
export type SiteBuilder = "wordpress" | "webflow" | "shopify" | "ghost";

/**
 * Where a connected site builder keeps the user's blog. None of it is secret:
 * the sign-in details are kept apart, sealed, in PublishingDestination.credential.
 */
export interface SiteBuilderSettings {
  /** What the user sees, for example "WordPress at example.com, as asha". */
  label: string;
  /** WordPress or Ghost: the site's https address the API lives under. */
  apiBase?: string;
  /** Shopify: the store's myshopify.com name, without the domain. */
  shop?: string;
  /** Shopify: which blog articles go into. Webflow: which site. */
  blogId?: string;
  blogHandle?: string;
  siteId?: string;
  /** Webflow: the CMS collection articles go into, and its fields. */
  collectionId?: string;
  collectionSlug?: string;
  fields?: { body: string; summary?: string };
  /** Shopify: the name articles are signed with (the store's name). */
  authorName?: string;
  /** Shopify and Webflow: the public address posts are shown under. */
  publicBase?: string;
  connectedAt: string;
  connectedBy: string;
}

/** Where approved articles go. Works with any kind of site. */
export interface PublishingDestination {
  kind: "webhook" | "manual" | SiteBuilder;
  /** An https address on the user's side that accepts the article. */
  webhookUrl?: string;
  /**
   * The key used to sign each request, so the site can tell it came from
   * Seofonic. Stripped before the state reaches a browser (see publicState).
   */
  secret?: string;
  /** The last test send. */
  test?: { at: string; ok: boolean; message: string };
  /** A connected site builder: where the blog is. */
  builder?: SiteBuilderSettings;
  /**
   * The site builder's sign-in details, encrypted with
   * PUBLISHING_ENCRYPTION_KEY. Never sent to a browser (see publicState).
   */
  credential?: string;
}

export interface PlanItem {
  id: string;
  /** The working topic: a search or a question, as found. */
  topic: string;
  primaryKeyword: string;
  intent: KeywordRecord["intent"];
  /** Where the topic came from. Never invented. */
  source:
    | { kind: "action"; actionId: string; ruleId: string; why: string }
    | { kind: "keyword"; keywordId: string; why: string }
    | { kind: "user"; why: string };
  /** YYYY-MM-DD */
  publishDate: string;
  status: "planned" | "writing" | "done" | "skipped";
  articleId?: string;
}

export interface ContentPlan {
  createdAt: string;
  /** First and last day the plan covers. */
  from: string;
  to: string;
  items: PlanItem[];
  /** What the plan was built from, for the page to say. */
  basis: string[];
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
  /**
   * "quick": read during the request, up to 25 pages, without a browser.
   * "full": Seofonic's own crawler, in the background, up to 100 pages,
   * with a browser for pages that need JavaScript. Older checks lack it.
   */
  mode?: "quick" | "full";
  /** How many pages were read with a browser because their HTML needed JavaScript. */
  rendered?: number;
  /** Why pages that need JavaScript were read without a browser, when that happened. */
  renderNote?: string;
  /** True when the crawl read every page it found: none left over the page limit or out of time. Older checks lack it. */
  complete?: boolean;
  /** Addresses that redirected to another page of the site while the crawl read them. Older checks lack it. */
  redirects?: { from: string; to: string }[];
  /** Checks that compare pages with each other: links, copies, canonical tags, hreflang. Older checks lack it. */
  crossPage?: CrossPageCheck[];
}

/** The latest run of the full crawl in the background. */
export interface CrawlRun {
  status: "queued" | "running" | "done" | "failed";
  requestedAt: string;
  startedAt?: string;
  finishedAt?: string;
  /** What went wrong, in plain words, when status is "failed". */
  message?: string;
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

/** Visits to one landing page, or one channel, as Google Analytics measured them. */
export interface AnalyticsRow {
  /** The landing page path ("/pricing"), or the channel name in `channels`. */
  name: string;
  sessions: number;
  engagedSessions: number;
  /** What the property marks as key events (Google's new name for conversions). */
  keyEvents: number;
  /** Total revenue in the property's currency. 0 when the site records none. */
  revenue: number;
}

/** A Google Analytics 4 report for one website, read with the owner's Google grant. */
export interface AnalyticsReport {
  /** "properties/123456789" */
  property: string;
  propertyName: string;
  /** First and last day read, YYYY-MM-DD. The last day is yesterday. */
  from: string;
  to: string;
  fetchedAt: string;
  /** The property's currency code, or null when Google didn't say. */
  currency: string | null;
  /** Hosts counted: only this website's own domain and its subdomains. */
  hostPattern: string;
  /** Every channel, most sessions first. */
  channels: AnalyticsRow[];
  /** Top landing pages for visits from organic search, most sessions first. */
  organicPages: AnalyticsRow[];
  /** Top landing pages for every channel, most sessions first. */
  allPages: AnalyticsRow[];
  /** True when Google sampled any of the reports. */
  sampled: boolean;
}

/** A Google Analytics property with a web stream on this website's domain. */
export interface AnalyticsChoice {
  property: string;
  name: string;
  /** The web stream's address, such as https://www.example.com. */
  stream: string;
}

/** Per-website Google Analytics settings. The Google grant itself is stored encrypted on the server. */
export interface GoogleAnalyticsSettings {
  /** The property Seofonic reads. Absent until one is chosen. */
  property?: string;
  propertyName?: string;
  /** Properties the connected Google account can read that measure this website. */
  choices?: AnalyticsChoice[];
  /** The last time Seofonic read Analytics, and how it went. */
  checkedAt?: string;
  ok?: boolean;
  message?: string;
  report?: AnalyticsReport;
}

export interface WorkspaceState {
  /** The latest whole-site check. Older workspaces lack it until the next check. */
  siteCheck?: SiteCheck;
  /** The full crawl in the background, when Seofonic's crawler is switched on. */
  crawl?: CrawlRun;
  searchConsole?: SearchConsoleSettings;
  /** Google Analytics traffic and key events. Absent until the owner connects it. */
  googleAnalytics?: GoogleAnalyticsSettings;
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
  /** Absent until an owner first saves the mode. */
  agentSettings?: AgentSettings;
  monthlyArticlesUsed: number;
  monthlyArticlesLimit: number;
  businessProfile: BusinessProfileField[];
  latestAudit: AuditReport;
  keywords: KeywordRecord[];
  discovery?: { items: KeywordRecord[]; note: string; createdAt: string; country: string };
  competitors: Competitor[];
  /** The latest check of who ranks for the saved keywords. Absent until the user runs one. */
  serpCheck?: SerpCheck;
  articles: ArticleRecord[];
  /** The 30-day content plan. Absent until the user builds one. */
  contentPlan?: ContentPlan;
  publishing?: PublishingDestination;
  /** The month monthlyArticlesUsed counts, as YYYY-MM. */
  articlesMonth?: string;
  tasks: SeoTaskRecord[];
  gscMetrics: GscMetricRow[];
  recommendations: OptimizationRecommendation[];
  integrations: IntegrationStatus[];
}
