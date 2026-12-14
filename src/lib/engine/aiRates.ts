/** Sampled AI answer rates, each with its sample size and a 95% range. */
import { metric, notAvailable, type Metric, type Period } from "./metric";
import type { AiAnswer, AiEngine } from "./model";
import { wilson } from "./stats";

/** A rate needs at least this many successful answers per engine before it is shown. */
export const MIN_ANSWERS_FOR_RATE = 30;

export function answerPeriod(answers: AiAnswer[]): Period | null {
  if (!answers.length) return null;
  const days = answers.map((a) => a.runAt).sort();
  return { from: days[0], to: days[days.length - 1] };
}

export function sampledRate(k: number, n: number, period: Period | null): Metric {
  if (n < MIN_ANSWERS_FOR_RATE || !period)
    return notAvailable("%", "ai_sampling", `Needs ${MIN_ANSWERS_FOR_RATE} answers, has ${n}.`);
  return metric(k / n, "%", "sampled", "ai_sampling", period, {
    sampleSize: n,
    range: wilson(k, n),
  });
}

export interface EngineRates {
  engine: AiEngine;
  answers: number;
  failed: number;
  mentionRate: Metric;
  citationRate: Metric;
}

export function ratesByEngine(answers: AiAnswer[]): EngineRates[] {
  const engines = [...new Set(answers.map((a) => a.engine))].sort();
  return engines.map((engine) => {
    const all = answers.filter((a) => a.engine === engine);
    const ok = all.filter((a) => a.ok);
    const period = answerPeriod(ok);
    return {
      engine,
      answers: ok.length,
      failed: all.length - ok.length,
      mentionRate: sampledRate(ok.filter((a) => a.mentioned).length, ok.length, period),
      citationRate: sampledRate(ok.filter((a) => a.siteCited).length, ok.length, period),
    };
  });
}

/** Brand mentions as a share of mentions of the brand and all its competitors. */
export function shareOfVoice(answers: AiAnswer[]): Metric {
  const ok = answers.filter((a) => a.ok);
  const brand = ok.filter((a) => a.mentioned).length;
  const all = brand + ok.reduce((s, a) => s + a.competitorsMentioned.length, 0);
  if (ok.length < MIN_ANSWERS_FOR_RATE || !all)
    return notAvailable("%", "ai_sampling", `Needs ${MIN_ANSWERS_FOR_RATE} answers that name the brand or a competitor.`);
  return metric(brand / all, "%", "sampled", "ai_sampling", answerPeriod(ok), {
    sampleSize: all,
    range: wilson(brand, all),
  });
}
