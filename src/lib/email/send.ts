/**
 * Sends one email with Resend (https://resend.com) over its HTTP API.
 * Off until both RESEND_API_KEY and EMAIL_FROM are set on the server, so
 * nothing is ever sent from a preview or a local copy by accident.
 */

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Resend refuses a second send with the same key for 24 hours. */
  idempotencyKey: string;
  /** One-click unsubscribe address (RFC 8058), shown by mail apps. */
  unsubscribeUrl?: string;
}

export function emailConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return null;
  return { apiKey, from, replyTo: process.env.EMAIL_REPLY_TO?.trim() || undefined };
}

export type SendResult = { ok: true; id: string | null } | { ok: false; error: string };

export async function sendEmail(mail: OutgoingEmail, fetcher: typeof fetch = fetch): Promise<SendResult> {
  const config = emailConfig();
  if (!config) return { ok: false, error: "Email sending is off: RESEND_API_KEY and EMAIL_FROM aren’t both set." };
  const headers: Record<string, string> = {};
  if (mail.unsubscribeUrl) {
    headers["List-Unsubscribe"] = `<${mail.unsubscribeUrl}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  try {
    const res = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${config.apiKey}`,
        "content-type": "application/json",
        "idempotency-key": mail.idempotencyKey.slice(0, 256),
      },
      body: JSON.stringify({
        from: config.from,
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        reply_to: config.replyTo,
        headers,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) return { ok: false, error: `Resend answered ${res.status}: ${body.message ?? "no reason given"}` };
    return { ok: true, id: body.id ?? null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "The email couldn’t be sent." };
  }
}
