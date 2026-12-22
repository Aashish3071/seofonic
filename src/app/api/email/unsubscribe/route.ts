import { adminClient } from "@/lib/store/admin";
import { readUnsubscribeToken, type EmailKind } from "@/lib/email/links";

const NAMES: Record<EmailKind, string> = {
  weekly: "weekly reports",
  monthly: "monthly reports",
  alerts: "alerts",
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function page(title: string, body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | SEOFonic</title></head>
<body style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;max-width:520px;margin:48px auto;padding:0 16px;color:#16161d;line-height:1.5">
<h1 style="font-size:22px">${esc(title)}</h1>${body}
<p><a href="/app/account#emails" style="color:#16161d">Choose which emails you get</a></p></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

/**
 * Opening the link shows a button, so a mail scanner that follows links
 * doesn't turn emails off by itself. Mail apps' own one-click unsubscribe
 * (RFC 8058) posts to the same address and is handled by POST.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t");
  const read = readUnsubscribeToken(token);
  if (!read) return page("This link doesn’t work", "<p>It may have been cut short. You can change your emails on your account page.</p>", 400);
  return page(
    `Turn off ${NAMES[read.kind]}?`,
    `<form method="post"><input type="hidden" name="t" value="${esc(token!)}"><button style="font-size:16px;padding:10px 18px;border-radius:8px;border:0;background:#16161d;color:#fff;cursor:pointer">Turn off ${esc(NAMES[read.kind])}</button></form>`,
  );
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  let token = url.searchParams.get("t");
  if (!token) {
    const form = await request.formData().catch(() => null);
    token = form ? String(form.get("t") ?? "") : null;
  }
  const read = readUnsubscribeToken(token);
  if (!read) return page("This link doesn’t work", "<p>You can change your emails on your account page.</p>", 400);
  const db = adminClient();
  if (!db) return page("That didn’t save", "<p>Please try again later, or change your emails on your account page.</p>", 503);
  const { error } = await db
    .from("seofonic_email_settings")
    .upsert({ user_id: read.userId, [read.kind]: false }, { onConflict: "user_id" });
  if (error) return page("That didn’t save", "<p>Please try again, or change your emails on your account page.</p>", 500);
  return page(`${NAMES[read.kind][0].toUpperCase()}${NAMES[read.kind].slice(1)} are off`, "<p>You won’t get these emails any more. You can turn them back on any time.</p>");
}
