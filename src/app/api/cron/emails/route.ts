import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { adminClient } from "@/lib/store/admin";
import { tidyState } from "@/lib/store/tidy";
import { findAlerts } from "@/lib/reports/alerts";
import { compose, deliver, sendingOn, type Outcome } from "@/lib/reports/deliver";
import { logId, planWorkspace, type Recipient } from "@/lib/reports/schedule";
import type { WorkspaceState } from "@/lib/types";

export const maxDuration = 60;
// Stop starting a new website once this much of the minute has gone.
const BUDGET_MS = 45_000;

function authorised(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const sent = request.headers.get("authorization") ?? "";
  const want = "Bearer " + secret;
  return !!secret && sent.length === want.length && timingSafeEqual(Buffer.from(sent), Buffer.from(want));
}

const mask = (email: string) => email.replace(/^(.).*(@.*)$/, "$1…$2");

/**
 * Runs once a day from Vercel Cron, after the weekly re-run. Sends the
 * weekly report on Mondays, the monthly report on the 1st, and alerts every
 * day, to everyone with access to a website who hasn't turned them off.
 *
 * Add ?dry=1 to see what would be sent without sending or logging anything.
 * Without RESEND_API_KEY and EMAIL_FROM every run is a dry run.
 */
export async function GET(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  const db = adminClient();
  if (!db) return NextResponse.json({ error: "SUPABASE_SECRET_KEY isn’t set, so emails are off." }, { status: 503 });
  const dry = new URL(request.url).searchParams.get("dry") === "1" || !sendingOn();

  const started = Date.now();
  const now = new Date();
  const { data, error } = await db.rpc("seofonic_email_recipients");
  if (error) return NextResponse.json({ error: "Recipients couldn’t be read. Has the email migration been run?" }, { status: 500 });

  const byWorkspace = new Map<string, Recipient[]>();
  for (const r of (data ?? []) as Recipient[]) {
    const list = byWorkspace.get(r.workspace_id) ?? [];
    list.push(r);
    byWorkspace.set(r.workspace_id, list);
  }

  const counts: Record<Outcome | "planned", number> = { planned: 0, sent: 0, empty: 0, failed: 0, already_sent: 0 };
  const preview: { to: string; kind: string; subject: string | null; host: string }[] = [];
  const errors = new Set<string>();
  let skipped = 0;
  for (const [workspaceId, people] of byWorkspace) {
    if (Date.now() - started > BUDGET_MS) {
      skipped += 1;
      continue;
    }
    const { data: row } = await db.from("seofonic_workspaces").select("state, hostname").eq("id", workspaceId).single();
    if (!row) continue;
    const state = row.state as WorkspaceState;
    const alerts = findAlerts(tidyState(state, row.hostname), now);
    const since = new Date(now.getTime() - 40 * 86_400_000).toISOString();
    const { data: log } = await db
      .from("seofonic_email_log")
      .select("workspace_id, user_id, kind, key")
      .eq("workspace_id", workspaceId)
      .gte("sent_at", since);
    const sent = new Set(((log ?? []) as Parameters<typeof logId>[0][]).map(logId));
    for (const item of planWorkspace(people, alerts, sent, now)) {
      counts.planned += 1;
      const mail = compose(item, state, now);
      if (dry) {
        preview.push({ to: mask(item.recipient.email), kind: item.kind, subject: mail?.subject ?? null, host: item.recipient.hostname });
        continue;
      }
      const result = await deliver(db, item, mail);
      counts[result.outcome] += 1;
      if (result.error) errors.add(result.error);
    }
  }
  return NextResponse.json({
    sending: dry ? "off (dry run)" : "on",
    ...counts,
    websitesLeftForTomorrow: skipped,
    ...(dry ? { preview: preview.slice(0, 50) } : {}),
    ...(errors.size ? { errors: [...errors].slice(0, 5) } : {}),
  });
}
