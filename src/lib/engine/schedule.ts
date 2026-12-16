/**
 * When a website's analysis runs again by itself. Kept apart from the
 * re-run itself so the workspace screen can ask without loading the crawler.
 */
import { daysBetween } from "./stats";

export const RERUN_AFTER_DAYS = 7;

/** True when the last analysis is a week old or more, or there is none yet. */
export function dueForRerun(ranAt: string | null | undefined, today: string): boolean {
  if (!ranAt) return true;
  return daysBetween(ranAt.slice(0, 10), today) >= RERUN_AFTER_DAYS;
}

/** Orders workspaces oldest analysis first and keeps the ones that are due. */
export function pickDue<T extends { ranAt: string | null }>(rows: T[], today: string): T[] {
  return rows
    .filter((r) => dueForRerun(r.ranAt, today))
    .sort((a, b) => (a.ranAt ?? "").localeCompare(b.ranAt ?? ""));
}
