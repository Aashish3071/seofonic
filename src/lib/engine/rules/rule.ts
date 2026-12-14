import type { Period } from "../metric";
import type { CheckWindow, Dataset, Effort, Finding, Severity } from "../model";
import type { CurveBand, BandId } from "../ctrCurve";
import type { Pair } from "../searchData";

export interface RuleContext {
  data: Dataset;
  /** Last finished Search Console day, or null when Search Console has none. */
  end: string | null;
  /** The 28 days ending on `end`. */
  window: Period | null;
  /** Pairs in that window. */
  pairs: Pair[];
  curve: Record<BandId, CurveBand> | null;
}

export type RuleResult =
  | { status: "ran"; findings: Finding[] }
  | { status: "not_enough_data"; reason: string };

export interface Rule {
  id: string;
  /** Bumped whenever a threshold changes; findings keep the version that made them. */
  version: number;
  kind: "traditional" | "ai";
  name: string;
  /** Starting thresholds, stored with the version. */
  thresholds: Record<string, number>;
  action: { type: string; effort: Effort; severity: Severity };
  checkAfter: CheckWindow;
  run(ctx: RuleContext): RuleResult;
}

/** Stable id for the same rule version and subject. */
export function findingId(ruleId: string, version: number, ...parts: (string | undefined)[]) {
  let hash = 0;
  for (const ch of parts.filter(Boolean).join("|"))
    hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return `${ruleId.toLowerCase()}v${version}-${(hash >>> 0).toString(36)}`;
}

export const skip = (reason: string): RuleResult => ({ status: "not_enough_data", reason });
export const ran = (findings: Finding[]): RuleResult => ({ status: "ran", findings });

/** Plain wording of a Search Console requirement. */
export const NEEDS_GSC = "Connect Search Console to run this rule.";
