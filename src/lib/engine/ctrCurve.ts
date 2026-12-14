/**
 * The site's own click-rate curve by position, built from its non-branded
 * Search Console pairs. Seofonic never uses an industry chart: each site is
 * compared with itself.
 */
import type { Pair } from "./searchData";
import { median, quantile } from "./stats";

export type BandId = "1" | "2" | "3" | "4-5" | "6-10";

export const BANDS: { id: BandId; min: number; max: number }[] = [
  { id: "1", min: 1, max: 1 },
  { id: "2", min: 2, max: 2 },
  { id: "3", min: 3, max: 3 },
  { id: "4-5", min: 4, max: 5 },
  { id: "6-10", min: 6, max: 10 },
];

/** A band needs this many query and page pairs before rules may use it. */
export const MIN_PAIRS_PER_BAND = 30;
/** Pairs with fewer impressions are too noisy to shape the curve. */
export const MIN_IMPRESSIONS_FOR_CURVE = 20;

export function bandFor(position: number): BandId | null {
  const rounded = Math.round(position);
  return BANDS.find((b) => rounded >= b.min && rounded <= b.max)?.id ?? null;
}

export type CurveBand =
  | { band: BandId; status: "ok"; pairs: number; median: number; p25: number; p75: number }
  | { band: BandId; status: "not_enough_data"; pairs: number; need: number };

export function buildCurve(all: Pair[]): Record<BandId, CurveBand> {
  const byBand = new Map<BandId, number[]>();
  for (const p of all) {
    if (p.branded || p.position === null || p.ctr === null) continue;
    if (p.impressions < MIN_IMPRESSIONS_FOR_CURVE) continue;
    const band = bandFor(p.position);
    if (!band) continue;
    const list = byBand.get(band) ?? [];
    list.push(p.ctr);
    byBand.set(band, list);
  }
  const out = {} as Record<BandId, CurveBand>;
  for (const { id } of BANDS) {
    const rates = byBand.get(id) ?? [];
    out[id] =
      rates.length >= MIN_PAIRS_PER_BAND
        ? {
            band: id,
            status: "ok",
            pairs: rates.length,
            median: median(rates),
            p25: quantile(rates, 0.25),
            p75: quantile(rates, 0.75),
          }
        : { band: id, status: "not_enough_data", pairs: rates.length, need: MIN_PAIRS_PER_BAND };
  }
  return out;
}
