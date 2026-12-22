/**
 * Builds and sends the emails one run plans, with a claim in the email log
 * before each send so two runs at once can't both send it. A send that
 * fails gives its claim back, so the next run tries again.
 */
import { emailConfig, sendEmail } from "@/lib/email/send";
import { unsubscribeToken, type EmailKind } from "@/lib/email/links";
import { origin } from "@/lib/origin";
import { tidyState } from "@/lib/store/tidy";
import type { WorkspaceState } from "@/lib/types";
import { buildReport, hasContent } from "./build";
import { renderAlerts, renderReport, type EmailLinks, type RenderedEmail } from "./render";
import type { PlannedEmail } from "./schedule";

export function linksFor(userId: string, kind: EmailKind): EmailLinks {
  const base = origin();
  const token = unsubscribeToken(userId, kind);
  return {
    workspace: `${base}/app`,
    settings: `${base}/app/account#emails`,
    unsubscribe: token ? `${base}/api/email/unsubscribe?t=${encodeURIComponent(token)}` : null,
  };
}

/** The email a planned item becomes, or null when a report has nothing real to say. */
export function compose(item: PlannedEmail, state: WorkspaceState, now: Date): RenderedEmail | null {
  const { recipient } = item;
  if (item.kind === "alert") {
    if (!item.alerts?.length) return null;
    return renderAlerts(recipient.hostname, item.alerts, linksFor(recipient.user_id, "alerts"));
  }
  const report = buildReport(tidyState(state, recipient.hostname), recipient.hostname, item.kind, now);
  if (!hasContent(report)) return null;
  return renderReport(report, linksFor(recipient.user_id, item.kind));
}

type Db = {
  from: (t: string) => any; // eslint-disable-line @typescript-eslint/no-explicit-any
};

export type Outcome = "sent" | "empty" | "failed" | "already_sent";

export async function deliver(db: Db, item: PlannedEmail, mail: RenderedEmail | null): Promise<{ outcome: Outcome; error?: string }> {
  const { recipient } = item;
  const rows = item.keys.map((key) => ({
    workspace_id: recipient.workspace_id,
    user_id: recipient.user_id,
    kind: item.kind,
    key,
  }));
  const claim = await db
    .from("seofonic_email_log")
    .upsert(rows, { onConflict: "workspace_id,user_id,kind,key", ignoreDuplicates: true })
    .select("key");
  if (claim.error) return { outcome: "failed", error: "The email log couldn’t be written." };
  const claimed = new Set(((claim.data ?? []) as { key: string }[]).map((r) => r.key));
  if (!claimed.size) return { outcome: "already_sent" };
  const release = () =>
    db.from("seofonic_email_log").delete()
      .eq("workspace_id", recipient.workspace_id).eq("user_id", recipient.user_id).eq("kind", item.kind)
      .in("key", [...claimed]);

  if (!mail) {
    // Nothing real to report: the claim stays, marked, so it isn't retried.
    await db.from("seofonic_email_log").update({ provider_id: "not_sent:empty" })
      .eq("workspace_id", recipient.workspace_id).eq("user_id", recipient.user_id).eq("kind", item.kind)
      .in("key", [...claimed]);
    return { outcome: "empty" };
  }
  const unsubscribe = linksFor(recipient.user_id, item.kind === "alert" ? "alerts" : item.kind).unsubscribe ?? undefined;
  const result = await sendEmail({
    to: recipient.email,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    idempotencyKey: `seofonic:${recipient.workspace_id}:${recipient.user_id}:${item.kind}:${[...claimed].sort().join(",")}`,
    unsubscribeUrl: unsubscribe,
  });
  if (!result.ok) {
    await release();
    return { outcome: "failed", error: result.error };
  }
  await db.from("seofonic_email_log").update({ provider_id: result.id ?? "sent" })
    .eq("workspace_id", recipient.workspace_id).eq("user_id", recipient.user_id).eq("kind", item.kind)
    .in("key", [...claimed]);
  return { outcome: "sent" };
}

export const sendingOn = () => emailConfig() !== null;
