/**
 * Helpers that turn Search Console days into the windows the rules compare.
 * Rules use final days only: a window ends on the last day Google has
 * finished, never on a provisional one.
 */
import type { Period } from "./metric";
import type { QueryDay } from "./model";
import { addDays } from "./stats";

export const WINDOW_DAYS = 28;

/** Last finished day in the data, or null when there is none. */
export function lastFinalDay(rows: QueryDay[], asOf: string): string | null {
  let last: string | null = null;
  for (const r of rows)
    if (!r.provisional && r.date <= asOf && (!last || r.date > last)) last = r.date;
  return last;
}

export function window28(end: string, offsetDays = 0): Period {
  const to = addDays(end, -offsetDays);
  return { from: addDays(to, -(WINDOW_DAYS - 1)), to };
}

/** The same 28 days a year earlier (364 days back keeps weekdays aligned). */
export const yearEarlier = (p: Period): Period => ({
  from: addDays(p.from, -364),
  to: addDays(p.to, -364),
});

export const inPeriod = (date: string, p: Period) => date >= p.from && date <= p.to;

export interface Totals {
  clicks: number;
  impressions: number;
  /** Impression-weighted average position; null with no impressions. */
  position: number | null;
  ctr: number | null;
  days: number;
}

export function totals(rows: QueryDay[]): Totals {
  let clicks = 0;
  let impressions = 0;
  let weighted = 0;
  const days = new Set<string>();
  for (const r of rows) {
    clicks += r.clicks;
    impressions += r.impressions;
    weighted += r.position * r.impressions;
    days.add(r.date);
  }
  return {
    clicks,
    impressions,
    position: impressions ? weighted / impressions : null,
    ctr: impressions ? clicks / impressions : null,
    days: days.size,
  };
}

export interface Pair extends Totals {
  query: string;
  page: string;
  branded: boolean;
}

/** Totals per query and page pair inside a period. */
export function pairs(rows: QueryDay[], p: Period): Pair[] {
  const groups = new Map<string, QueryDay[]>();
  for (const r of rows) {
    if (r.provisional || !inPeriod(r.date, p)) continue;
    const key = r.query + "\u0000" + r.page;
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }
  return [...groups.values()].map((list) => ({
    query: list[0].query,
    page: list[0].page,
    branded: list[0].branded,
    ...totals(list),
  }));
}

/** Totals per page inside a period, all queries together. */
export function pageTotals(rows: QueryDay[], p: Period): Map<string, Totals> {
  const groups = new Map<string, QueryDay[]>();
  for (const r of rows) {
    if (r.provisional || !inPeriod(r.date, p)) continue;
    const list = groups.get(r.page);
    if (list) list.push(r);
    else groups.set(r.page, [r]);
  }
  return new Map([...groups].map(([page, list]) => [page, totals(list)]));
}

/** True when Search Console has any finished day inside the period. */
export const covers = (rows: QueryDay[], p: Period) =>
  rows.some((r) => !r.provisional && inPeriod(r.date, p));

/** Marks a row as branded when it names the brand or one of its aliases. */
export function isBranded(query: string, names: string[]): boolean {
  const q = " " + query.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  return names
    .map((n) => n.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim())
    .filter((n) => n.length > 1)
    .some((n) => q.includes(" " + n + " ") || q.includes(" " + n.replace(/ /g, "") + " "));
}
