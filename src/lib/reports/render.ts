/**
 * Turns a report or a set of alerts into an email: a subject, plain HTML
 * with inline styles (mail apps ignore style sheets) and a text copy.
 * Everything shown comes from the report; empty sections are left out.
 */
import type { Alert } from "./alerts";
import type { Report, ReportLine } from "./build";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export interface EmailLinks {
  /** The workspace, e.g. https://www.seofonic.com/app */
  workspace: string;
  /** Account page where every email can be switched on or off. */
  settings: string;
  /** One-click turn-off for this kind of email, when it can be signed. */
  unsubscribe: string | null;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const safeUrl = (u: string | undefined) => (u && /^https?:\/\//i.test(u) ? u : undefined);

const fmtDate = (d: string) =>
  new Date(d + (d.length === 10 ? "T00:00:00Z" : "")).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const num = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-GB") : n.toFixed(1));

const FONT = "font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif";

function shell(title: string, intro: string, body: string, links: EmailLinks, why: string) {
  const footer = [
    `<a href="${esc(links.settings)}" style="color:#5b5b66">Change which emails you get</a>`,
    links.unsubscribe ? `<a href="${esc(links.unsubscribe)}" style="color:#5b5b66">Turn these off</a>` : "",
  ].filter(Boolean).join(" · ");
  return `<!doctype html><html><body style="margin:0;background:#f5f5f7;${FONT};color:#16161d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px">
<tr><td style="padding:28px 28px 8px">
<p style="margin:0 0 4px;font-size:13px;color:#5b5b66">SEOFonic</p>
<h1 style="margin:0 0 8px;font-size:22px;line-height:1.3">${esc(title)}</h1>
<p style="margin:0;font-size:15px;line-height:1.5;color:#3a3a44">${esc(intro)}</p>
</td></tr>
${body}
<tr><td style="padding:16px 28px 28px">
<a href="${esc(links.workspace)}" style="display:inline-block;background:#16161d;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:15px">Open your workspace</a>
</td></tr>
</table>
<p style="max-width:600px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#5b5b66">${esc(why)}<br>${footer}</p>
</td></tr></table></body></html>`;
}

function section(heading: string, lines: ReportLine[]) {
  if (!lines.length) return "";
  const items = lines.map((l) => {
    const url = safeUrl(l.url);
    const title = url ? `<a href="${esc(url)}" style="color:#16161d">${esc(l.title)}</a>` : esc(l.title);
    const detail = l.detail ? `<br><span style="color:#5b5b66;font-size:14px">${esc(l.detail)}</span>` : "";
    return `<li style="margin:0 0 10px;font-size:15px;line-height:1.45">${title}${detail}</li>`;
  }).join("");
  return `<tr><td style="padding:16px 28px 0"><h2 style="margin:0 0 8px;font-size:16px">${esc(heading)}</h2><ul style="margin:0;padding-left:20px">${items}</ul></td></tr>`;
}

function textSection(heading: string, lines: ReportLine[]) {
  if (!lines.length) return "";
  return `\n${heading}\n` + lines.map((l) => `- ${l.title}${l.detail ? `: ${l.detail}` : ""}${safeUrl(l.url) ? ` (${l.url})` : ""}`).join("\n") + "\n";
}

const SECTIONS: [keyof Pick<Report, "issues" | "pendingApprovals" | "completedTasks" | "publishedArticles" | "opportunities" | "upcoming">, string][] = [
  ["issues", "Problems to fix first"],
  ["pendingApprovals", "Waiting for your approval"],
  ["completedTasks", "Fixed and confirmed"],
  ["publishedArticles", "Articles published"],
  ["opportunities", "Best next actions"],
  ["upcoming", "Coming up"],
];

function change(now: number, before: number | null) {
  if (before === null) return "";
  return now === before ? " (same as the 28 days before)" : ` (${num(before)} in the 28 days before)`;
}

export function renderReport(r: Report, links: EmailLinks): RenderedEmail {
  const label = r.kind === "weekly" ? "Weekly" : "Monthly";
  const span = `${fmtDate(r.from)} to ${fmtDate(r.to)}`;
  const subject = `${label} SEO report for ${r.hostname}: ${span}`;
  const counts = [
    r.issues.length ? `${r.issues.length} ${r.issues.length === 1 ? "problem" : "problems"} to fix first` : "",
    r.pendingApprovals.length ? `${r.pendingApprovals.length} waiting for approval` : "",
    r.completedTasks.length ? `${r.completedTasks.length} fixed` : "",
    r.publishedArticles.length ? `${r.publishedArticles.length} published` : "",
  ].filter(Boolean);
  const intro = counts.length
    ? `${r.hostname}, ${span}: ${counts.join(", ")}.`
    : `${r.hostname}, ${span}. Nothing was fixed, published or waiting for approval in this period.`;

  let facts = "";
  let factsText = "";
  const factRows: string[] = [];
  if (r.healthScore !== null) factRows.push(`Website health score: ${num(r.healthScore)} out of 100`);
  if (r.search) {
    for (const row of r.search.rows) {
      factRows.push(`${row.label}: ${num(row.now)}${change(row.now, row.before)}`);
    }
  }
  if (factRows.length) {
    const note = r.search
      ? `Search figures are measured by Google Search Console for ${fmtDate(r.search.from)} to ${fmtDate(r.search.to)}.`
      : "Search figures appear here once Search Console is connected.";
    facts = `<tr><td style="padding:16px 28px 0"><h2 style="margin:0 0 8px;font-size:16px">Where things stand</h2><ul style="margin:0;padding-left:20px">${factRows
      .map((f) => `<li style="margin:0 0 6px;font-size:15px">${esc(f)}</li>`).join("")}</ul><p style="margin:6px 0 0;font-size:13px;color:#5b5b66">${esc(note)}</p></td></tr>`;
    factsText = `\nWhere things stand\n${factRows.map((f) => `- ${f}`).join("\n")}\n${note}\n`;
  }

  const body = facts + SECTIONS.map(([k, h]) => section(h, r[k])).join("");
  const checked = r.lastCheckedAt ? `Last checked ${fmtDate(r.lastCheckedAt.slice(0, 10))}.` : "";
  const why = `You get this ${r.kind} report because you have access to ${r.hostname} in SEOFonic. ${checked}`.trim();
  const text =
    `${subject}\n\n${intro}\n` + factsText + SECTIONS.map(([k, h]) => textSection(h, r[k])).join("") +
    `\nOpen your workspace: ${links.workspace}\n\n${why}\nChange which emails you get: ${links.settings}\n` +
    (links.unsubscribe ? `Turn these off: ${links.unsubscribe}\n` : "");
  return { subject, html: shell(`${label} report for ${r.hostname}`, intro, body, links, why), text };
}

export function renderAlerts(hostname: string, alerts: Alert[], links: EmailLinks): RenderedEmail {
  const subject = alerts.length === 1
    ? `${hostname}: ${alerts[0].title}`
    : `${hostname}: ${alerts.length} things need attention`;
  const intro = alerts.length === 1
    ? "Something on your website needs attention."
    : `${alerts.length} things on your website need attention.`;
  const lines = alerts.map((a) => ({ title: a.title, detail: a.detail }));
  const why = `You get alerts because you have access to ${hostname} in SEOFonic.`;
  const text =
    `${subject}\n\n${intro}\n` + textSection("What happened", lines) +
    `\nOpen your workspace: ${links.workspace}\n\n${why}\nChange which emails you get: ${links.settings}\n` +
    (links.unsubscribe ? `Turn these off: ${links.unsubscribe}\n` : "");
  return { subject, html: shell(subject, intro, section("What happened", lines), links, why), text };
}
