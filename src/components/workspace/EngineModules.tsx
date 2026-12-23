"use client";

/**
 * Workspace pages that read the analysis engine: Connections, Performance,
 * the pages a website check read, and the honest page for tools that aren't
 * built yet. Nothing here shows a figure the engine didn't measure.
 */
import { useState, type ReactNode } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type { CrossPageCheck, SearchConsoleSettings, WorkspaceState } from "@/lib/types";
import type { SourceState } from "@/lib/engine/model";
import { SOURCE_ENV } from "@/lib/engine/sources/env";
import { SOURCE_NAMES, formatDate, type SourceId } from "@/lib/engine/metric";
import { STATUS_WORD } from "./Dashboard";

const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toFixed(1)}%`);
const pos = (v: number | null) => (v === null ? "—" : v.toFixed(1));
const num = (v: number) => v.toLocaleString("en-US");
const path = (url: string) => {
  try {
    const u = new URL(url);
    return u.pathname + u.search || "/";
  } catch {
    return url;
  }
};

function statusLine(s: SourceState) {
  if (s.status === "connected") return `Read ${formatDate(s.fetchedAt.slice(0, 10))}`;
  return s.reason;
}

const WHAT_IT_DOES: Partial<Record<SourceId, string>> = {
  crawl: "Reads the pages of your website: titles, descriptions, headings, structured data, robots rules and AI crawler access.",
  search_console_ai: "Clicks lost to Google’s AI Overviews (rule A6).",
  ...Object.fromEntries(Object.entries(SOURCE_ENV).map(([k, v]) => [k, v.switchesOn])),
};

/** The Search Console card: which property, who to add, and a live access check. */
function SearchConsoleCard({
  state,
  source,
  workspaceId,
  searchOAuth,
  onAnalyse,
  serviceAccount,
  ownershipVerified,
  hostname,
  onSaved,
  readOnly,
}: {
  state: WorkspaceState;
  source: SourceState | undefined;
  workspaceId: string;
  searchOAuth?: "linked" | "ready" | "error";
  onAnalyse: () => void;
  serviceAccount: string | null;
  ownershipVerified: boolean;
  hostname: string;
  onSaved: (s: SearchConsoleSettings) => void;
  readOnly: boolean;
}) {
  const settings = state.searchConsole;
  const linked = searchOAuth === "linked";
  const available = !!serviceAccount || linked || searchOAuth === "ready";
  const outcome = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("gsc");
  const [property, setProperty] = useState(settings?.property ?? `sc-domain:${hostname}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function post(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/search-console", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-workspace": workspaceId },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(data.error ?? "That didn’t work. Try again.");
      if (data.url) return window.location.assign(data.url);
      if (data.reload) return window.location.assign("/app?view=integrations");
      onSaved(data.searchConsole);
      setProperty(data.searchConsole.property);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="connCard" data-status={available ? (source?.status ?? "not_connected") : "not_connected"}>
      <header>
        <h3>{SOURCE_NAMES.search_console}</h3>
        <span className="connStatus">{linked ? "Linked" : source?.status === "connected" && state.analysis ? "On" : "Off"}</span>
      </header>
      <p>{WHAT_IT_DOES.search_console}</p>
      {searchOAuth === "error" && <p role="alert">Connection storage is unavailable. Please try again later.</p>}
      {outcome && outcome !== "connected" && <p role="alert">{outcome === "property" ?
        "Google could not read that property. Check the address and your permissions, then reconnect." :
        "Google connection did not finish. Verify your domain and try again."}</p>}
      {!available ? (
        <p className="wsMuted">Google access is unavailable. Your workspace owner can check the connection settings.</p>
      ) : (
        <ol className="connSteps">
          <li data-done={ownershipVerified || undefined}>
            {ownershipVerified
              ? `You’ve verified that you own ${hostname}.`
              : `Verify that you own ${hostname} with the DNS record at the top of this page. Seofonic reads Search Console only for verified websites.`}
          </li>
          {serviceAccount && !linked && <li>
            In Search Console, open Settings, then Users and permissions, and add <code>{serviceAccount}</code> as a user.
            Restricted access is enough.
          </li>}
          <li>
            <form
              className="connForm"
              onSubmit={(e) => {
                e.preventDefault();
                post({ action: "save", property });
              }}
            >
              <label>
                Property
                <input
                  value={property}
                  onChange={(e) => setProperty(e.target.value)}
                  placeholder={`sc-domain:${hostname}`}
                  disabled={readOnly}
                />
              </label>
              <button className="wsBtn" disabled={busy || readOnly}>
                Save
              </button>
            </form>
            <small className="wsMuted">
              A domain property looks like sc-domain:{hostname}. A URL property looks like https://www.{hostname}/.
            </small>
          </li>
        </ol>
      )}
      {(linked || searchOAuth === "ready") && <div className="connFoot">
        <button className="wsBtn" disabled={busy || readOnly || !ownershipVerified || property !== (settings?.property ?? "sc-domain:" + hostname)}
          onClick={() => post({action:"connect"})}>{linked ? "Reconnect Google" : "Connect Google Search Console"}</button>
        {linked && <button className="wsBtn" disabled={busy || readOnly} onClick={() => post({action:"disconnect"})}>Disconnect</button>}
        <p className="wsMuted">Read-only access for this website. Search reports are visible to your workspace team.</p>
      </div>}
      {(serviceAccount || linked) && (
        <div className="connFoot">
          <button
            className="wsBtn wsBtn--primary"
            disabled={busy || readOnly || !ownershipVerified}
            onClick={() => post({ action: "check" })}
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : null} Check access
          </button>
          <button className="wsBtn" disabled={busy || readOnly || !ownershipVerified} onClick={onAnalyse}>Refresh search data</button>
          {settings?.checkedAt && (
            <span className={settings.ok ? "connOk" : "connBad"}>
              {settings.message} ({formatDate(settings.checkedAt.slice(0, 10))})
            </span>
          )}
        </div>
      )}
      {source && source.status !== "connected" && <p className="wsMuted">Last analysis: {statusLine(source)}</p>}
      {error && <p className="actionError">{error}</p>}
    </article>
  );
}

export function ConnectionsModule({
  state,
  sources,
  workspaceId,
  searchOAuth,
  onAnalyse,
  serviceAccount,
  ownershipVerified,
  hostname,
  readOnly,
  onState,
  onCheckSite,
  running,
  extra,
}: {
  state: WorkspaceState;
  /** Source states from the server, used until the first analysis. */
  sources: SourceState[];
  workspaceId: string;
  searchOAuth?: "linked" | "ready" | "error";
  onAnalyse: () => void;
  serviceAccount: string | null;
  ownershipVerified: boolean;
  hostname: string;
  readOnly: boolean;
  onState: (fn: (prev: WorkspaceState) => WorkspaceState) => void;
  onCheckSite: () => void;
  running: string | null;
  /** More connection cards, shown after Search Console (Google Analytics). */
  extra?: ReactNode;
}) {
  const list = state.analysis?.sources ?? sources;
  const byId = new Map(list.map((s) => [s.source, s]));
  const others = list.filter(s => !["search_console","crawl","google_ads","dataforseo"].includes(s.source));
  const current = sources.find(s => s.source === "google_ads" || s.source === "dataforseo");
  if (current) {
    const last = byId.get(current.source);
    others.push(current.status !== "connected" ? current : last && last.status !== "not_connected" ? last :
      {source:current.source, status:"not_enough_data", reason:"Ready to test. Choose a market in Keywords and find suggestions."});
  }
  const crawl = byId.get("crawl");
  const check = state.siteCheck;
  return (
    <div className="connGrid">
      <article className="connCard" data-status={crawl?.status ?? (check ? "connected" : "not_enough_data")}>
        <header>
          <h3>{SOURCE_NAMES.crawl}</h3>
          <span className="connStatus">{check || crawl?.status === "connected" ? "On" : "Needs data"}</span>
        </header>
        <p>{WHAT_IT_DOES.crawl}</p>
        <p className="wsMuted">
          {check
            ? `Last checked ${formatDate(check.checkedAt.slice(0, 10))}: ${check.pages.length} of ${check.found} pages found${
                check.sitemap ? `, from ${check.sitemap}` : ", from links on the home page (no sitemap found)"
              }.`
            : "Only the home page has been checked so far."}
        </p>
        <CrawlLine state={state} />
        {!readOnly && (
          <div className="connFoot">
            <button className="wsBtn" disabled={!!running || state.crawl?.status === "queued" || state.crawl?.status === "running"} onClick={onCheckSite}>
              <RefreshCw size={14} /> {state.crawl?.status === "failed" ? "Retry website check" : "Check the whole site again"}
            </button>
          </div>
        )}
      </article>
      <SearchConsoleCard
        state={state}
        source={byId.get("search_console")}
        workspaceId={workspaceId}
        searchOAuth={searchOAuth}
        onAnalyse={onAnalyse}
        serviceAccount={serviceAccount}
        ownershipVerified={ownershipVerified}
        hostname={hostname}
        readOnly={readOnly}
        onSaved={(searchConsole) => onState((prev) => ({ ...prev, searchConsole }))}
      />
      {extra}
      {others.map((s) => (
        <article key={s.source} className="connCard" data-status={s.status}>
          <header>
            <h3>{SOURCE_NAMES[s.source]}</h3>
            <span className="connStatus">{STATUS_WORD[s.status]}</span>
          </header>
          {WHAT_IT_DOES[s.source] && <p>{WHAT_IT_DOES[s.source]}</p>}
          <p className="wsMuted">{statusLine(s)}</p>
          {s.status === "not_connected" && <p className="wsMuted">{s.howToConnect}</p>}
        </article>
      ))}
      <p className="wsMuted connNote">
        Connect Search Console and Google Analytics separately for each website. Other research sources are managed by Seofonic.
      </p>
    </div>
  );
}

/** Measured Search Console figures from the latest analysis. */
export function PerformanceModule({ state, open }: { state: WorkspaceState; open: (v: "integrations") => void }) {
  const a = state.analysis;
  const [tab, setTab] = useState<"queries" | "pages">("queries");
  const [band, setBand] = useState(-1);
  const sc = a?.sources.find((s) => s.source === "search_console");
  const saved = a?.previousSearch;
  const report = a?.search && a.window ? { search: a.search, window: a.window } : saved;
  if (!report)
    return (
      <div className="wsEmpty">
        <h2>No search figures yet</h2>
        <p>
          {sc && sc.status !== "connected"
            ? `Search Console: ${sc.reason}`
            : a
              ? "Search Console has no finished days for this site yet."
              : "Run the analysis to read Search Console."}
        </p>
        <button className="wsBtn" onClick={() => open("integrations")}>
          Set up Search Console
        </button>
      </div>
    );
  type Row = { query?: string; page: string; clicks: number; impressions: number; ctr: number | null; position: number | null };
  const depth = report.search.depth;
  const selected = tab === "queries" ? depth?.[band] : undefined;
  const rows: Row[] = tab === "queries" ? selected?.rows ?? report.search.queries : report.search.pages;
  return (
    <div className="perf">
      {saved && <p role="alert">The latest import failed. Showing the last successful report.{" "}
        <button className="wsBtn" onClick={() => open("integrations")}>Check connection</button>
      </p>}
      <p className="wsMuted">
        Measured in Google Search Console, {formatDate(report.window.from)} to {formatDate(report.window.to)}. Position is
        an impression-weighted average. Unreported searches have no rank here.
      </p>
      <div className="chartSwitch">
        {(["queries", "pages"] as const).map((t) => (
          <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "queries" ? "Searches" : "Pages"}
          </button>
        ))}
      </div>
      {tab === "queries" && depth && (
        <div className="perfDepth">
          <label>Average position{" "}
            <select value={band} onChange={(e) => setBand(Number(e.target.value))}>
              <option value={-1}>All positions</option>
              {depth.map((d, i) => <option key={d.label} value={i}>{d.label}</option>)}
            </select>
          </label>
          {selected && <p role="status">
            {selected.count ? <>{num(selected.count)} search and page pairs · {num(selected.impressions)} impressions · {num(selected.clicks)} clicks</>
              : "No reported searches in this range. Google may omit low-volume searches."}
          </p>}
          {!!selected?.count && band === 2 && <p className="wsMuted">
            Start with the most visible page below. Check whether it answers the search directly and whether related pages link to it.
          </p>}
        </div>
      )}
      {rows.length > 0 && <div className="perfTable">
        <table>
          <caption>Top {rows.length} by impressions</caption>
          <thead>
            <tr>
              <th>{tab === "queries" ? "Search and page" : "Page"}</th>
              <th>Clicks</th>
              <th>Impressions</th>
              <th>Click rate</th>
              <th>Avg. position</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={(r.query ?? "") + r.page}>
                <td>{r.query ?? path(r.page)}{r.query && <small className="wsMuted" title={r.page}>{path(r.page)}</small>}</td>
                <td>{num(r.clicks)}</td>
                <td>{num(r.impressions)}</td>
                <td>{pct(r.ctr)}</td>
                <td>{pos(r.position)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
    </div>
  );
}

/** Where Seofonic's own background crawler stands, if it has run. */
function CrawlLine({ state }: { state: WorkspaceState }) {
  const crawl = state.crawl;
  const check = state.siteCheck;
  if (crawl?.status === "queued")
    return <p className="wsMuted" role="status">Waiting for the background check to start. You can keep working.</p>;
  if (crawl?.status === "running")
    return (
      <p className="wsMuted">
        {crawl.message ?? "Checking up to 100 pages in the background."}
        The result shows here when it’s done.
      </p>
    );
  if (crawl?.status === "failed")
    return <p className="wsMuted">The last full crawl didn’t finish. {crawl.message ?? ""}</p>;
  if (check?.mode === "full")
    return (
      <p className="wsMuted">
        Full crawl: {check.rendered ?? 0} {check.rendered === 1 ? "page needed" : "pages needed"} a browser to read.
        {check.renderNote ? ` ${check.renderNote}` : ""}
      </p>
    );
  return null;
}

/** The pages the latest whole-site check read, and the ones it skipped. */
export function SitePages({ state }: { state: WorkspaceState }) {
  const check = state.siteCheck;
  if (!check) return null;
  return (
    <section className="sitePages">
      <h2>
        Pages checked <span>{check.pages.length}</span>
      </h2>
      <p className="wsMuted">
        Whole-site check on {formatDate(check.checkedAt.slice(0, 10))}. {check.found} pages found
        {check.sitemap ? " in the sitemap and home page links" : " from home page links"}; up to {check.limit} are read
        each time, shallowest first.
        {check.mode === "full" &&
          ` Read by Seofonic’s crawler; ${check.rendered ?? 0} needed a browser because they show their content with JavaScript.`}
      </p>
      <div className="tableWrap">
      <table>
        <thead>
          <tr>
            <th>Page</th>
            <th>Score</th>
            <th>Problems</th>
          </tr>
        </thead>
        <tbody>
          {check.pages.map((p) => (
            <tr key={p.url}>
              <td>{path(p.url)}</td>
              <td>{p.healthScore}/100</td>
              <td>{p.issues.filter((i) => i.status === "open").length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <CrossPageChecks checks={check.crossPage} />
      {check.skipped.length > 0 && (
        <details>
          <summary>Pages not read ({check.skipped.length})</summary>
          <ul>
            {check.skipped.slice(0, 50).map((s) => (
              <li key={s.url}>
                {path(s.url)}: {s.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

const CROSS_STATUS: Record<CrossPageCheck["status"], string> = {
  pass: "Pass",
  fail: "Problem",
  unknown: "Not checked",
  not_applicable: "Not used",
};

/** Checks that compare the pages of the whole-site check with each other. */
export function CrossPageChecks({ checks }: { checks: CrossPageCheck[] | undefined }) {
  if (!checks)
    return (
      <div className="crossPage">
        <h3>Checks across pages</h3>
        <p className="wsMuted">
          Run “Check the whole site again” to compare pages with each other: broken internal links, copied titles and
          text, canonical tags and hreflang.
        </p>
      </div>
    );
  const failing = checks.filter((c) => c.status === "fail").length;
  return (
    <div className="crossPage">
      <h3>
        Checks across pages <span>{failing ? `${failing} with problems` : "no problems found"}</span>
      </h3>
      <p className="wsMuted">
        These compare the pages this check read with each other. Pages it didn’t read aren’t judged. Problems also show
        in Actions.
      </p>
      <ul>
        {checks.map((c) => (
          <li key={c.id} data-status={c.status}>
            <div className="crossHead">
              <strong>{c.label}</strong>
              <span className="crossStatus">{CROSS_STATUS[c.status]}</span>
            </div>
            <p className="wsMuted">{c.evidence}</p>
            {c.status === "fail" && c.items.length > 0 && (
              <details>
                <summary>
                  {c.count > c.items.length ? `First ${c.items.length} of ${c.count}` : `Show ${c.items.length}`} · how to fix
                </summary>
                <p>{c.fix}</p>
                <ul>
                  {c.items.map((i) => (
                    <li key={i.url + i.detail}>
                      <span>{path(i.url)}</span>: {i.detail}
                      {i.related.length > 0 && (
                        <small className="wsMuted"> Pages involved: {i.related.map(path).join(", ")}</small>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tools that aren't built yet say so, with nothing made up in their place. */
export function ComingLater({ what }: { what: string }) {
  return (
    <div className="wsEmpty">
      <h2>Coming later</h2>
      <p>{what}</p>
    </div>
  );
}
