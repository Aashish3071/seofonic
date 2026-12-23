"use client";

/**
 * Google Analytics in the workspace: the Connections card and the traffic
 * report on the Performance page. Every figure is Google's own, for this
 * website's domain only; nothing is estimated or filled in.
 */
import { useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type { AnalyticsReport, AnalyticsRow, GoogleAnalyticsSettings, WorkspaceState } from "@/lib/types";
import { formatDate } from "@/lib/engine/metric";

export type AnalyticsOAuth = "linked" | "ready" | "error";

const num = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 0 });
const rate = (part: number, whole: number) => (whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : "—");
const money = (v: number, currency: string | null) => {
  try {
    return currency ? v.toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: 0 }) : num(v);
  } catch {
    return num(v);
  }
};

const OUTCOMES: Record<string, string> = {
  connected: "",
  choose: "Google Analytics is connected. Choose which property measures this website.",
  none: "Google Analytics is connected, but none of the properties your Google account can read has a web stream on this website. Add one in Google Analytics, then look again.",
  verify: "Google Analytics didn’t connect. Only the owner of a verified website can connect it.",
  reconnect: "Google didn’t send lasting access. Remove Seofonic from your Google Account permissions, then connect again.",
  expired: "That connection took too long. Please try again.",
  cancelled: "Google Analytics wasn’t connected.",
  failed: "Google Analytics didn’t connect. Please try again.",
};

async function call(workspaceId: string, body: Record<string, unknown>) {
  const res = await fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-workspace": workspaceId },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Error(data.error ?? "That didn’t work. Try again.");
  if (data.url) window.location.assign(data.url);
  else if (data.reload) window.location.assign("/app?view=integrations");
  return data.googleAnalytics as GoogleAnalyticsSettings | undefined;
}

/** The Google Analytics card on Connections. */
export function AnalyticsCard({
  state, workspaceId, oauth, isOwner, ownershipVerified, hostname, readOnly, onSaved,
}: {
  state: WorkspaceState;
  workspaceId: string;
  /** Undefined when Google Analytics isn't switched on, or for people other than the owner. */
  oauth?: AnalyticsOAuth;
  isOwner: boolean;
  ownershipVerified: boolean;
  hostname: string;
  readOnly: boolean;
  onSaved: (s: GoogleAnalyticsSettings) => void;
}) {
  const ga = state.googleAnalytics;
  const linked = oauth === "linked" || (!isOwner && !!ga?.property);
  const outcome = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("ga");
  const [choice, setChoice] = useState(ga?.property ?? ga?.choices?.[0]?.property ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function run(body: Record<string, unknown>) {
    setBusy(String(body.action));
    setError("");
    try {
      const saved = await call(workspaceId, body);
      if (saved) onSaved(saved);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const choices = ga?.choices ?? [];
  return (
    <article className="connCard" data-status={linked && ga?.ok ? "connected" : "not_connected"}>
      <header>
        <h3>Google Analytics</h3>
        <span className="connStatus">{linked ? (ga?.property ? "Linked" : "Choose property") : "Off"}</span>
      </header>
      <p>Visits, engagement and key events (conversions) for each landing page, so you can see which pages bring customers, not only clicks.</p>
      {oauth === "error" && <p role="alert">Connection storage is unavailable. Please try again later.</p>}
      {outcome && OUTCOMES[outcome] && <p role="status">{OUTCOMES[outcome]}</p>}
      {!oauth && !linked ? (
        <p className="wsMuted">
          {isOwner ? "Google Analytics isn’t switched on for Seofonic yet." : "Only this website’s owner can connect Google Analytics."}
        </p>
      ) : (
        <ol className="connSteps">
          <li data-done={ownershipVerified || undefined}>
            {ownershipVerified
              ? `You’ve verified that you own ${hostname}.`
              : `Verify that you own ${hostname} with the DNS record at the top of this page. Seofonic reads Google Analytics only for verified websites.`}
          </li>
          <li data-done={linked || undefined}>
            {linked
              ? "Google Analytics is connected with read-only access."
              : "Connect the Google account that can view this website’s Google Analytics 4 property."}
          </li>
          {linked && isOwner && (
            <li data-done={!!ga?.property || undefined}>
              {choices.length ? (
                <form className="connForm" onSubmit={(e) => { e.preventDefault(); void run({ action: "select", property: choice }); }}>
                  <label>
                    Property
                    <select value={choice} onChange={(e) => setChoice(e.target.value)} disabled={readOnly}>
                      {choices.map((c) => (
                        <option key={c.property} value={c.property}>{c.name} ({c.stream.replace(/^https?:\/\//, "")})</option>
                      ))}
                    </select>
                  </label>
                  <button className="wsBtn" disabled={!!busy || readOnly || !choice || choice === ga?.property}>Use this property</button>
                </form>
              ) : (
                <span>No property your Google account can read has a web stream on {hostname} yet.</span>
              )}
              <small className="wsMuted">
                Only properties with a web stream on {hostname} are listed.{" "}
                <button type="button" className="wsLink" disabled={!!busy || readOnly} onClick={() => void run({ action: "list" })}>
                  Look again
                </button>
              </small>
            </li>
          )}
        </ol>
      )}
      {isOwner && (oauth === "ready" || oauth === "linked") && (
        <div className="connFoot">
          <button className="wsBtn" disabled={!!busy || readOnly || !ownershipVerified} onClick={() => void run({ action: "connect" })}>
            {linked ? "Reconnect Google" : "Connect Google Analytics"}
          </button>
          {linked && (
            <button className="wsBtn" disabled={!!busy || readOnly} onClick={() => void run({ action: "disconnect" })}>Disconnect</button>
          )}
          <p className="wsMuted">Read-only access for this website. Traffic reports are visible to your workspace team.</p>
        </div>
      )}
      {linked && ga?.property && (
        <div className="connFoot">
          <button className="wsBtn wsBtn--primary" disabled={!!busy || readOnly || !ownershipVerified} onClick={() => void run({ action: "refresh" })}>
            {busy === "refresh" ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Refresh traffic data
          </button>
          {ga.checkedAt && (
            <span className={ga.ok ? "connOk" : "connBad"}>
              {ga.message} ({formatDate(ga.checkedAt.slice(0, 10))})
            </span>
          )}
        </div>
      )}
      {error && <p className="actionError">{error}</p>}
    </article>
  );
}

/** Paths Google reports for landing pages, shown as they are; "(not set)" gets a plain name. */
const pageName = (name: string) => (name === "(not set)" ? "Not recorded by Analytics" : name || "/");

/** Search Console clicks for the same path, when the latest search report has that page. */
function clicksByPath(state: WorkspaceState) {
  const pages = state.analysis?.search?.pages ?? state.analysis?.previousSearch?.search.pages ?? [];
  const map = new Map<string, number>();
  for (const p of pages) {
    try {
      const path = new URL(p.page).pathname;
      map.set(path, (map.get(path) ?? 0) + p.clicks);
    } catch {
      /* not a full address */
    }
  }
  return map;
}

function Figures({ report, organic }: { report: AnalyticsReport; organic: AnalyticsRow | undefined }) {
  const total = report.channels.reduce(
    (t, c) => ({ sessions: t.sessions + c.sessions, keyEvents: t.keyEvents + c.keyEvents, revenue: t.revenue + c.revenue }),
    { sessions: 0, keyEvents: 0, revenue: 0 },
  );
  const o = organic ?? { name: "Organic Search", sessions: 0, engagedSessions: 0, keyEvents: 0, revenue: 0 };
  return (
    <div className="gaFigures">
      <div><span>Visits from search</span><strong>{num(o.sessions)}</strong><small>{rate(o.sessions, total.sessions)} of {num(total.sessions)} visits</small></div>
      <div><span>Key events from search</span><strong>{num(o.keyEvents)}</strong><small>{num(total.keyEvents)} from all channels</small></div>
      <div><span>Engaged visits from search</span><strong>{rate(o.engagedSessions, o.sessions)}</strong><small>{num(o.engagedSessions)} engaged visits</small></div>
      {total.revenue > 0 && (
        <div><span>Revenue from search</span><strong>{money(o.revenue, report.currency)}</strong><small>{money(total.revenue, report.currency)} from all channels</small></div>
      )}
    </div>
  );
}

/** Google Analytics traffic and key events on the Performance page. */
export function TrafficModule({ state, open }: { state: WorkspaceState; open: (v: "integrations") => void }) {
  const ga = state.googleAnalytics;
  const report = ga?.report;
  const [tab, setTab] = useState<"organic" | "all" | "channels">("organic");
  if (!report)
    return (
      <section className="perf gaReport" aria-label="Google Analytics">
        <h2>Visits and key events</h2>
        <p className="wsMuted">
          {ga?.checkedAt && !ga.ok
            ? `Google Analytics: ${ga.message}`
            : ga?.property
              ? "Refresh traffic data in Connections to read Google Analytics."
              : "Connect Google Analytics to see which pages bring visits and key events (conversions)."}
        </p>
        <div><button className="wsBtn" onClick={() => open("integrations")}>Set up Google Analytics</button></div>
      </section>
    );
  const organic = report.channels.find((c) => c.name === "Organic Search");
  const rows = tab === "organic" ? report.organicPages : tab === "all" ? report.allPages : report.channels;
  const clicks = tab === "channels" ? null : clicksByPath(state);
  const showClicks = !!clicks?.size;
  const revenue = rows.some((r) => r.revenue > 0);
  return (
    <section className="perf gaReport" aria-label="Google Analytics">
      <h2>Visits and key events</h2>
      {ga?.ok === false && (
        <p role="alert">The latest read failed: {ga.message} Showing the report from {formatDate(report.fetchedAt.slice(0, 10))}.</p>
      )}
      <p className="wsMuted">
        Measured in Google Analytics ({report.propertyName}), {formatDate(report.from)} to {formatDate(report.to)}, for
        this website’s domain only. Key events are the actions your Analytics property marks as key events (formerly
        conversions). Google can still update the last two days.{report.sampled ? " Google sampled part of this report." : ""}
      </p>
      <Figures report={report} organic={organic} />
      <div className="chartSwitch">
        {(["organic", "all", "channels"] as const).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "organic" ? "Pages from search" : t === "all" ? "Pages, all visits" : "Channels"}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <p className="wsMuted">
          {tab === "organic" ? "Google Analytics recorded no visits from organic search in these dates." : "Google Analytics recorded no visits in these dates."}
        </p>
      ) : (
        <div className="perfTable">
          <table>
            <caption>
              {tab === "channels" ? "Every channel" : `Top ${rows.length} landing pages`} by visits
            </caption>
            <thead>
              <tr>
                <th>{tab === "channels" ? "Channel" : "Landing page"}</th>
                <th>Visits</th>
                <th>Engaged</th>
                <th>Key events</th>
                <th>Key event rate</th>
                {revenue && <th>Revenue</th>}
                {showClicks && <th title="Google Search Console clicks to the same page, from the latest search report">Search clicks</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <td>{tab === "channels" ? r.name : pageName(r.name)}</td>
                  <td>{num(r.sessions)}</td>
                  <td>{rate(r.engagedSessions, r.sessions)}</td>
                  <td>{num(r.keyEvents)}</td>
                  <td>{rate(r.keyEvents, r.sessions)}</td>
                  {revenue && <td>{money(r.revenue, report.currency)}</td>}
                  {showClicks && <td>{clicks!.has(r.name.split("?")[0]) ? num(clicks!.get(r.name.split("?")[0])!) : "—"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab !== "channels" && (
        <p className="wsMuted">
          Key event rate is key events per visit. A page with many visits from search and no key events is worth a look:
          check that it asks visitors to take the next step.
        </p>
      )}
    </section>
  );
}
