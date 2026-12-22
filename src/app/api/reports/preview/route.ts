import { session } from "@/lib/store/workspace";
import { findAlerts } from "@/lib/reports/alerts";
import { buildReport } from "@/lib/reports/build";
import { linksFor } from "@/lib/reports/deliver";
import { renderAlerts, renderReport } from "@/lib/reports/render";

/**
 * Shows the signed-in person the email they'd get today for the website
 * they have open: ?kind=weekly (default), monthly or alerts. Sends nothing.
 */
export async function GET(request: Request) {
  const ctx = await session();
  if (!ctx?.row) return new Response("Please sign in and open a website first.", { status: 401 });
  const kind = new URL(request.url).searchParams.get("kind") ?? "weekly";
  const { row, user } = ctx;
  const now = new Date();
  let html: string;
  if (kind === "alerts") {
    const alerts = findAlerts(row.state, now);
    html = alerts.length
      ? renderAlerts(row.hostname, alerts, linksFor(user.id, "alerts")).html
      : `<!doctype html><p style="font-family:sans-serif;margin:40px">No alerts for ${row.hostname} right now. Seofonic only emails an alert when something fails, a connection stops working, a critical problem is found or a monthly allowance is used up.</p>`;
  } else {
    const k = kind === "monthly" ? "monthly" : "weekly";
    html = renderReport(buildReport(row.state, row.hostname, k, now), linksFor(user.id, k)).html;
  }
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src https: data:",
    },
  });
}
