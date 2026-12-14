/**
 * PageSpeed Insights lab tests. Used only to explain why real visitors find
 * a page slow; a lab test never sets a score on its own.
 */
import type { LabResult } from "../model";

interface Audit {
  title?: string;
  numericValue?: number;
  details?: { type?: string; overallSavingsMs?: number };
}

export function toLabResult(url: string, data: unknown, fetchedAt: string): LabResult | null {
  const lh = (data as { lighthouseResult?: { categories?: { performance?: { score?: number } }; audits?: Record<string, Audit> } })
    .lighthouseResult;
  if (!lh?.audits) return null;
  const a = lh.audits;
  const score = lh.categories?.performance?.score;
  const opportunities = Object.values(a)
    .filter((x) => x.details?.type === "opportunity" && (x.details.overallSavingsMs ?? 0) >= 300 && x.title)
    .sort((x, y) => (y.details!.overallSavingsMs ?? 0) - (x.details!.overallSavingsMs ?? 0))
    .map((x) => x.title!);
  return {
    url,
    fetchedAt,
    performance: typeof score === "number" ? Math.round(score * 100) : null,
    lcpMs: a["largest-contentful-paint"]?.numericValue ?? null,
    tbtMs: a["total-blocking-time"]?.numericValue ?? null,
    cls: a["cumulative-layout-shift"]?.numericValue ?? null,
    opportunities,
  };
}

export async function fetchLab(url: string, key = process.env.PAGESPEED_API_KEY): Promise<LabResult | null> {
  const q = new URLSearchParams({ url, strategy: "mobile", category: "performance" });
  if (key?.trim()) q.set("key", key.trim());
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, {
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) return null;
  return toLabResult(url, await res.json(), new Date().toISOString());
}
