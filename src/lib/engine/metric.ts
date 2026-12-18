/**
 * Every number Seofonic shows carries four tags: a label, a source, the period
 * it covers and, where it applies, a sample size. A number missing any of
 * them is never shown (see `displayable`).
 */

export type Label = "measured" | "estimated" | "sampled" | "not_available";

export type SourceId =
  | "search_console"
  | "search_console_ai"
  | "dataforseo"
  | "google_ads"
  | "crux"
  | "pagespeed"
  | "crawl"
  | "ai_sampling"
  | "profile";

export const SOURCE_NAMES: Record<SourceId, string> = {
  search_console: "Google Search Console",
  search_console_ai: "Search Console AI report",
  dataforseo: "DataForSEO",
  google_ads: "Google Ads keyword ideas",
  crux: "Chrome UX Report (real visitors)",
  pagespeed: "PageSpeed Insights (lab test)",
  crawl: "Seofonic's page check",
  ai_sampling: "Seofonic's AI answer sample",
  profile: "Your verified business profile",
};

export const LABEL_NAMES: Record<Label, string> = {
  measured: "Measured",
  estimated: "Estimated",
  sampled: "Sampled",
  not_available: "Not available",
};

/** Dates are YYYY-MM-DD; both ends are included. */
export interface Period {
  from: string;
  to: string;
}

export interface Metric {
  value: number | null;
  /** What the number counts, in plain words: "clicks", "impressions", "%"... */
  unit: string;
  label: Label;
  source: SourceId;
  period: Period | null;
  sampleSize?: number;
  /** 95% range for sampled rates, low and high, same unit as value. */
  range?: [number, number];
  /** True when the period includes days Google may still change. */
  provisional?: boolean;
  /** Why the value is missing, in plain words. */
  reason?: string;
}

export function metric(
  value: number | null,
  unit: string,
  label: Label,
  source: SourceId,
  period: Period | null,
  extra: Partial<Metric> = {},
): Metric {
  return { value, unit, label, source, period, ...extra };
}

export function notAvailable(
  unit: string,
  source: SourceId,
  reason: string,
): Metric {
  return { value: null, unit, label: "not_available", source, period: null, reason };
}

/** A number may reach the screen only with its label, source and period. */
export function displayable(m: Metric): boolean {
  return (
    m.value !== null &&
    Number.isFinite(m.value) &&
    m.label !== "not_available" &&
    !!m.source &&
    !!m.period?.from &&
    !!m.period?.to &&
    (m.label !== "sampled" || (m.sampleSize ?? 0) > 0)
  );
}

function fmt(value: number, unit: string) {
  if (unit === "%") return `${(value * 100).toFixed(value < 0.1 ? 1 : 0)}%`;
  if (unit === "position") return value.toFixed(1);
  return Math.round(value).toLocaleString("en-US");
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function formatDate(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS[m - 1]} ${y}`;
}

/** One line for the screen, e.g. "2,400 impressions (Measured, Google Search Console, 3 Nov 2026 to 30 Nov 2026)". */
export function describeMetric(m: Metric): string {
  if (!displayable(m)) return `Not available${m.reason ? `: ${m.reason}` : ""}`;
  const value = fmt(m.value!, m.unit);
  const unit = m.unit === "%" || m.unit === "position" ? "" : ` ${m.unit}`;
  const range = m.range ? `, range ${fmt(m.range[0], m.unit)} to ${fmt(m.range[1], m.unit)}` : "";
  const sample = m.sampleSize ? `, ${m.sampleSize} in sample` : "";
  const period =
    m.period!.from === m.period!.to ? formatDate(m.period!.from) : `${formatDate(m.period!.from)} to ${formatDate(m.period!.to)}`;
  const provisional = m.provisional ? ", includes provisional days" : "";
  return `${value}${unit} (${LABEL_NAMES[m.label]}, ${SOURCE_NAMES[m.source]}, ${period}${range}${sample}${provisional})`;
}
