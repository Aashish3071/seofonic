/**
 * Signed unsubscribe links. The signature uses a key derived from
 * CRON_SECRET, so a link can only turn off emails for the person it was
 * made for, and only the kind it names. No sign-in is needed to use one.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const EMAIL_KINDS = ["weekly", "monthly", "alerts"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];

function key() {
  const secret = process.env.CRON_SECRET?.trim();
  return secret ? createHmac("sha256", secret).update("seofonic-email-links-v1").digest() : null;
}

function sign(payload: string, k: Buffer) {
  return createHmac("sha256", k).update(payload).digest("base64url");
}

/** A token for turning off one kind of email for one person, or null without CRON_SECRET. */
export function unsubscribeToken(userId: string, kind: EmailKind): string | null {
  const k = key();
  if (!k) return null;
  const payload = `${userId}.${kind}`;
  return `${payload}.${sign(payload, k)}`;
}

export function readUnsubscribeToken(token: string | null | undefined): { userId: string; kind: EmailKind } | null {
  const k = key();
  if (!k || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, kind, sig] = parts;
  if (!/^[0-9a-f-]{36}$/i.test(userId) || !(EMAIL_KINDS as readonly string[]).includes(kind)) return null;
  const want = Buffer.from(sign(`${userId}.${kind}`, k));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return { userId, kind: kind as EmailKind };
}
