/**
 * The one shared data model every source is mapped into (stage 2 of the
 * pipeline). Rules read only these shapes, never a source's raw answer.
 */
import type { FieldData } from "@/lib/crawler/fieldData";
import type { AuditReport, BusinessProfileField, CrossPageCheck } from "@/lib/types";
import type { Metric, Period, SourceId } from "./metric";

export interface Site {
  domain: string;
  brandName: string;
  brandAliases: string[];
  competitors: { name: string; domain?: string }[];
  country: string;
  language: string;
  /** Business details, each marked verified or assumed. */
  profile: BusinessProfileField[];
}

/** Where a data source stands. "Not enough data" is a normal answer. */
export type SourceState =
  | { source: SourceId; status: "connected"; fetchedAt: string; note?: string }
  | {
      source: SourceId;
      status: "not_connected";
      reason: string;
      howToConnect: string;
      /** Vercel environment variables that switch it on. */
      envVars?: string[];
    }
  | { source: SourceId; status: "not_enough_data"; reason: string; have?: number; need?: number }
  | { source: SourceId; status: "error"; reason: string };

/** One Search Console row: one query on one page on one day. */
export interface QueryDay {
  query: string;
  page: string;
  /** Pacific Time date, as Google reports it. */
  date: string;
  clicks: number;
  impressions: number;
  /** Average position that day. */
  position: number;
  branded: boolean;
  /** Google may still change the last two or three days. */
  provisional: boolean;
}

export interface KeywordIdea {
  provider?: "google_ads" | "dataforseo";
  organicDifficultyEstimate?: number | null;
  keyword: string;
  country: string;
  language: string;
  /** YYYY-MM the figures were fetched. */
  fetchedMonth: string;
  /** Google's approximate figure; null when Google gives none. */
  avgMonthlySearches: number | null;
  competition: "LOW" | "MEDIUM" | "HIGH" | "UNSPECIFIED";
  bidLow: number | null;
  bidHigh: number | null;
  /** Confirmed by the user, never assumed: null means not yet confirmed. */
  relevant: boolean | null;
  mappedPage: string | null;
}

export interface AiPrompt {
  id: string;
  text: string;
  topic: string;
  source: "search_console" | "user";
  /** Only prompts the user approved are sampled. */
  approved: boolean;
}

export type AiEngine = "chatgpt" | "gemini" | "perplexity" | "claude";

export interface AiAnswer {
  promptId: string;
  engine: AiEngine;
  model: string;
  /** YYYY-MM-DD */
  runAt: string;
  location: string;
  /** Failed or empty answers are kept for the record and left out of every rate. */
  ok: boolean;
  mentioned: boolean;
  siteCited: boolean;
  citedUrls: string[];
  competitorsMentioned: string[];
  competitorsCited: string[];
  text: string;
}

/** One row of Google's generative AI report: page, day, AI Overview and AI Mode totals. */
export interface AiReportDay {
  page: string;
  date: string;
  impressions: number;
  clicks: number;
}

export interface LabResult {
  url: string;
  fetchedAt: string;
  performance: number | null;
  lcpMs: number | null;
  tbtMs: number | null;
  cls: number | null;
  /** Titles of Lighthouse's biggest savings, such as "Reduce unused JavaScript". */
  opportunities: string[];
}

/** Whether a third-party page that AI keeps citing already lists the site. */
export interface ListingCheck {
  url: string;
  checkedAt: string;
  listsSite: boolean;
}

/** Everything the rules can see for one site, as of one day. */
export interface Dataset {
  site: Site;
  /** The last day the analysis covers (YYYY-MM-DD). */
  asOf: string;
  sources: SourceState[];
  /** One audit per crawled page. */
  pages: AuditReport[];
  /** Checks that compare the crawled pages with each other, from the latest whole-site check. */
  crossPage?: CrossPageCheck[];
  /** When the whole-site check behind crossPage ran. */
  crossPageCheckedAt?: string;
  searchProperty?: string;
  queryDays: QueryDay[];
  keywords: KeywordIdea[];
  prompts: AiPrompt[];
  answers: AiAnswer[];
  aiReport: AiReportDay[];
  speed: FieldData | null;
  /** Why speed is null: not switched on, or Google has no data. */
  speedStatus: "ok" | "no_data" | "not_configured" | "error";
  /** PageSpeed lab tests, used to explain a slow page, never to score it. */
  lab: LabResult[];
  listings: ListingCheck[];
}

export type Severity = "critical" | "high" | "medium" | "low";
export type Confidence = "high" | "medium" | "low";
export type Effort = "small" | "medium" | "large";

/** A number with its tags, or a fact read on a page with where and when. */
export type Evidence =
  | { what: string; metric: Metric }
  | { what: string; fact: string; source: SourceId; date: string };

export interface Finding {
  /** Stable for the same rule version and subject. */
  id: string;
  ruleId: string;
  ruleVersion: number;
  subject: { page?: string; query?: string; promptId?: string; topic?: string; url?: string };
  severity: Severity;
  /** The rule in one plain sentence. */
  why: string;
  evidence: Evidence[];
  /** How far the trigger values sit above the rule's minimums (1 = exactly at). */
  margins: number[];
  /** True when the finding rests on estimated or sampled data. */
  usesEstimates: boolean;
  /** Rule-specific values the recommendation builder needs. */
  data: Record<string, unknown>;
}

export interface CheckWindow {
  /** Days after the fix before Seofonic measures again. */
  days: number | null;
  /** Plain words: "28 days", "next page check", "4 weekly AI samples". */
  label: string;
}

export interface RuleRun {
  ruleId: string;
  ruleVersion: number;
  name: string;
  status: "ran" | "not_enough_data";
  findings: number;
  /** Why it couldn't run, and what would fix it. */
  reason?: string;
}

export type Period28 = Period;
