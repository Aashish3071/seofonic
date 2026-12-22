/**
 * Who gets which email today. Pure, so it can be tested without a database.
 *
 * - Weekly report: on Monday, for the week before (Tuesday catches up if
 *   Monday's run ran out of time).
 * - Monthly report: on the 1st, for the month before (the 2nd catches up).
 * - Alerts: every run, for events not emailed to that person before.
 *
 * The email log's key makes a second send of the same thing impossible.
 */
import type { Alert } from "./alerts";
import { reportPeriod, type ReportKind } from "./build";

export interface Recipient {
  workspace_id: string;
  hostname: string;
  user_id: string;
  email: string;
  role: string;
  weekly: boolean;
  monthly: boolean;
  alerts: boolean;
}

export interface LogKey {
  workspace_id: string;
  user_id: string;
  kind: "weekly" | "monthly" | "alert";
  key: string;
}

export const logId = (l: LogKey) => `${l.workspace_id}|${l.user_id}|${l.kind}|${l.key}`;

/** The report kinds due today, with the log key each would use. */
export function reportsDue(now: Date): { kind: ReportKind; key: string }[] {
  const due: { kind: ReportKind; key: string }[] = [];
  const weekday = now.getUTCDay(); // 1 = Monday
  if (weekday === 1 || weekday === 2) due.push({ kind: "weekly", key: reportPeriod("weekly", now).from });
  const date = now.getUTCDate();
  if (date === 1 || date === 2) due.push({ kind: "monthly", key: reportPeriod("monthly", now).from.slice(0, 7) });
  return due;
}

export interface PlannedEmail {
  recipient: Recipient;
  kind: "weekly" | "monthly" | "alert";
  /** One key per report; one per alert in an alert email. */
  keys: string[];
  alerts?: Alert[];
}

/** Plans one workspace's emails for its people, skipping anything already in the log. */
export function planWorkspace(
  people: Recipient[],
  alerts: Alert[],
  sent: Set<string>,
  now: Date,
): PlannedEmail[] {
  const plan: PlannedEmail[] = [];
  const due = reportsDue(now);
  for (const person of people) {
    for (const { kind, key } of due) {
      if (!person[kind]) continue;
      if (sent.has(logId({ workspace_id: person.workspace_id, user_id: person.user_id, kind, key }))) continue;
      plan.push({ recipient: person, kind, keys: [key] });
    }
    if (person.alerts) {
      const fresh = alerts.filter(
        (a) => !sent.has(logId({ workspace_id: person.workspace_id, user_id: person.user_id, kind: "alert", key: a.key })),
      );
      if (fresh.length) plan.push({ recipient: person, kind: "alert", keys: fresh.map((a) => a.key), alerts: fresh });
    }
  }
  return plan;
}
