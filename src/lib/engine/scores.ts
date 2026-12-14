/**
 * Stage 3: scores. Every score is a tagged number. A score Seofonic can't
 * measure is shown as "Not available" with the reason, never as a guess.
 */
import type { FieldData } from "@/lib/crawler/fieldData";
import { ratesByEngine, shareOfVoice, type EngineRates } from "./aiRates";
import { metric, notAvailable, type Metric, type Period } from "./metric";
import type { Dataset } from "./model";
import { covers, inPeriod, totals, window28 } from "./searchData";
import { addDays } from "./stats";

export interface SearchScores {
  period: Period | null;
  clicks: Metric;
  impressions: Metric;
  ctr: Metric;
  position: Metric;
  /** The same four for the 28 days before, for comparison. */
  previous: { clicks: Metric; impressions: Metric; ctr: Metric; position: Metric } | null;
}

export interface Scores {
  technicalHealth: Metric;
  search: SearchScores;
  speed: { status: Dataset["speedStatus"]; data: FieldData | null; note: string };
  ai: { engines: EngineRates[]; shareOfVoice: Metric };
  freshness: Metric;
}

function searchMetrics(data: Dataset, p: Period) {
  const rows = data.queryDays.filter((r) => !r.provisional && inPeriod(r.date, p));
  const t = totals(rows);
  const m = (v: number | null, unit: string) =>
    v === null
      ? notAvailable(unit, "search_console", "No impressions in this period.")
      : metric(v, unit, "measured", "search_console", p);
  return {
    clicks: m(t.clicks, "clicks"),
    impressions: m(t.impressions, "impressions"),
    ctr: m(t.ctr, "%"),
    position: m(t.position, "position"),
  };
}

export function computeScores(data: Dataset, end: string | null): Scores {
  const home = data.pages[0];
  const technicalHealth = home
    ? metric(home.healthScore, "out of 100", "measured", "crawl", {
        from: home.crawledAt.slice(0, 10),
        to: home.crawledAt.slice(0, 10),
      }, { sampleSize: home.knownChecksCount })
    : notAvailable("out of 100", "crawl", "Run a website check first.");

  let search: SearchScores;
  if (!end) {
    const reason = "Connect Search Console to see clicks and positions.";
    search = {
      period: null,
      clicks: notAvailable("clicks", "search_console", reason),
      impressions: notAvailable("impressions", "search_console", reason),
      ctr: notAvailable("%", "search_console", reason),
      position: notAvailable("position", "search_console", reason),
      previous: null,
    };
  } else {
    const now = window28(end);
    const before = window28(addDays(now.from, -1));
    search = {
      period: now,
      ...searchMetrics(data, now),
      previous: covers(data.queryDays, before) ? searchMetrics(data, before) : null,
    };
  }

  const speedNote =
    data.speedStatus === "ok"
      ? "Measured from real Chrome visitors over Google’s last 28 days."
      : data.speedStatus === "not_configured"
        ? "Add CRUX_API_KEY in Vercel to switch on the real-visitor speed check."
        : data.speedStatus === "no_data"
          ? "Google doesn’t have enough real Chrome visits to this site yet."
          : "Google’s speed data couldn’t be read this time.";

  return {
    technicalHealth,
    search,
    speed: { status: data.speedStatus, data: data.speed, note: speedNote },
    ai: { engines: ratesByEngine(data.answers), shareOfVoice: shareOfVoice(data.answers) },
    freshness: notAvailable("days", "crawl", "Seofonic doesn’t measure content freshness yet."),
  };
}
