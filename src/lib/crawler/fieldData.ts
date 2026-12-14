/**
 * Real-visitor speed data (Core Web Vitals) from Google's Chrome UX Report.
 *
 * Google only publishes this for pages and sites with enough Chrome visitors,
 * so "no data" is a normal answer, not an error. The audit treats it as an
 * unscored check rather than a pass.
 *
 * Needs a Google Cloud API key with the Chrome UX Report API turned on, set as
 * CRUX_API_KEY. Without it the check stays unscored.
 */

export type VitalRating = "good" | "needs_improvement" | "poor";

export interface FieldMetric {
  /** 75th percentile value: milliseconds for LCP and INP, unitless for CLS. */
  p75: number;
  rating: VitalRating;
}

export interface FieldData {
  /** "page" when Google has data for this exact address, "site" when only for the whole site. */
  scope: "page" | "site";
  /** The address or origin Google reported on. */
  key: string;
  /** Collection period end, as YYYY-MM-DD, when Google gives one. */
  collectedTo: string | null;
  lcp: FieldMetric | null;
  inp: FieldMetric | null;
  cls: FieldMetric | null;
}

export type FieldDataResult =
  | { status: "ok"; data: FieldData }
  | { status: "no_data" }
  | { status: "not_configured" }
  | { status: "error"; reason: string };

const ENDPOINT = "https://chromeuxreport.googleapis.com/v1/records:queryRecord";
const TIMEOUT_MS = 6_000;

/** Google's published thresholds for a good and a poor 75th percentile. */
const THRESHOLDS = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
} as const;

export function rate(metric: keyof typeof THRESHOLDS, p75: number): VitalRating {
  const [good, poor] = THRESHOLDS[metric];
  if (p75 <= good) return "good";
  if (p75 > poor) return "poor";
  return "needs_improvement";
}

type CruxMetric = { percentiles?: { p75?: number | string } };
type CruxResponse = {
  record?: {
    key?: { url?: string; origin?: string };
    metrics?: Record<string, CruxMetric>;
    collectionPeriod?: {
      lastDate?: { year: number; month: number; day: number };
    };
  };
};

function metric(
  raw: CruxResponse,
  name: string,
  kind: keyof typeof THRESHOLDS,
): FieldMetric | null {
  const value = raw.record?.metrics?.[name]?.percentiles?.p75;
  if (value === undefined || value === null) return null;
  const p75 = Number(value);
  if (!Number.isFinite(p75)) return null;
  return { p75, rating: rate(kind, p75) };
}

/** Turns a CrUX API answer into the fields the audit uses. Exported for tests. */
export function parseCrux(raw: CruxResponse, scope: "page" | "site"): FieldData | null {
  const lcp = metric(raw, "largest_contentful_paint", "lcp");
  const inp = metric(raw, "interaction_to_next_paint", "inp");
  const cls = metric(raw, "cumulative_layout_shift", "cls");
  if (!lcp && !inp && !cls) return null;
  const last = raw.record?.collectionPeriod?.lastDate;
  return {
    scope,
    key: raw.record?.key?.url ?? raw.record?.key?.origin ?? "",
    collectedTo: last
      ? `${last.year}-${String(last.month).padStart(2, "0")}-${String(last.day).padStart(2, "0")}`
      : null,
    lcp,
    inp,
    cls,
  };
}

async function query(
  key: string,
  body: Record<string, string>,
): Promise<{ status: number; json: CruxResponse | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${ENDPOINT}?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, formFactor: "PHONE" }),
      signal: controller.signal,
      cache: "no-store",
    });
    const json = res.ok ? ((await res.json()) as CruxResponse) : null;
    return { status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Looks up phone visitors' speed data for one page, falling back to the whole
 * site when Google has none for the page itself.
 */
export async function fetchFieldData(pageUrl: string): Promise<FieldDataResult> {
  const key = process.env.CRUX_API_KEY?.trim();
  if (!key) return { status: "not_configured" };
  let origin: string;
  try {
    origin = new URL(pageUrl).origin;
  } catch {
    return { status: "error", reason: "invalid address" };
  }
  try {
    const page = await query(key, { url: pageUrl });
    if (page.json) {
      const data = parseCrux(page.json, "page");
      if (data) return { status: "ok", data };
    } else if (page.status !== 404) {
      return { status: "error", reason: `Google answered ${page.status}` };
    }
    const site = await query(key, { origin });
    if (site.json) {
      const data = parseCrux(site.json, "site");
      if (data) return { status: "ok", data };
    } else if (site.status !== 404) {
      return { status: "error", reason: `Google answered ${site.status}` };
    }
    return { status: "no_data" };
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    return { status: "error", reason: aborted ? "Google took too long" : "Google could not be reached" };
  }
}

function describe(name: string, m: FieldMetric | null, unit: "ms" | "") {
  if (!m) return null;
  const value = unit === "ms" ? `${(m.p75 / 1000).toFixed(m.p75 < 1000 ? 2 : 1)} s` : m.p75.toFixed(2);
  const label = m.rating === "good" ? "good" : m.rating === "poor" ? "poor" : "needs improvement";
  return `${name} ${value} (${label})`;
}

/** One line of evidence for the audit, in plain words. */
export function fieldEvidence(result: FieldDataResult): string {
  if (result.status === "not_configured")
    return "Not scored: real-visitor speed data isn’t switched on for this audit yet.";
  if (result.status === "no_data")
    return "Not scored: Google doesn’t publish real-visitor speed data for this page or site yet.";
  if (result.status === "error")
    return `Not scored: Google’s speed data couldn’t be read this time (${result.reason}).`;
  const { data } = result;
  const parts = [
    describe("Largest content", data.lcp, "ms"),
    describe("Response to taps", data.inp, "ms"),
    describe("Layout shift", data.cls, ""),
  ].filter(Boolean);
  const scope = data.scope === "page" ? "this page" : "the whole site (Google has no page-level data)";
  return `Phone visitors to ${scope}, 75th percentile: ${parts.join(", ")}.`;
}

/** Pass when every reported metric is good; unknown when nothing is reported. */
export function fieldStatus(result: FieldDataResult): "pass" | "fail" | "unknown" {
  if (result.status !== "ok") return "unknown";
  const ratings = [result.data.lcp, result.data.inp, result.data.cls]
    .filter((m): m is FieldMetric => m !== null)
    .map((m) => m.rating);
  if (ratings.length === 0) return "unknown";
  return ratings.every((r) => r === "good") ? "pass" : "fail";
}
