import type { WorkspaceState } from "@/lib/types";
import type { SourceState } from "@/lib/engine/model";
import { SOURCE_NAMES, describeMetric, displayable, formatDate, type Metric } from "@/lib/engine/metric";

const CONFIDENCE = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" } as const;

/** A figure as it should read on a tile: the value alone, or why there is none. */
function tile(m: Metric | undefined, empty: string): { value: string; note: string } {
  if (!m || !displayable(m)) return { value: "—", note: m?.reason ?? empty };
  const value =
    m.unit === "%" ? `${(m.value! * 100).toFixed(1)}%` : m.unit === "position" ? m.value!.toFixed(1) : m.value!.toLocaleString("en-US");
  return { value, note: describeMetric(m).replace(/^[^(]*\(/, "").replace(/\)$/, "") };
}

export const STATUS_WORD: Record<SourceState["status"], string> = {
  connected: "On",
  not_connected: "Off",
  not_enough_data: "Needs data",
  error: "Error",
};

export type DashboardTarget = "actions" | "audit" | "analytics" | "integrations";

/**
 * The overview, led by the analysis: the top fixes first, then the figures
 * they rest on, each saying whether it was measured and where it came from.
 */
export function Dashboard({
  state,
  open,
  running,
  canRun,
  onRun,
  sources,
}: {
  state: WorkspaceState;
  open: (view: DashboardTarget) => void;
  /** What the automatic run is doing now, or null when idle. */
  running: string | null;
  canRun: boolean;
  onRun: () => void;
  /** Source states from the server, used until the first analysis. */
  sources: SourceState[];
}) {
  const a = state.analysis;
  const check = state.siteCheck;
  const pages = check?.pages.length ?? (state.latestAudit?.checks.length ? 1 : 0);
  const health = tile(a?.scores.technicalHealth, "Run a website check first.");
  const clicks = tile(a?.scores.search.clicks, "Connect Search Console to see clicks.");
  const openCount = (a?.actions.length ?? 0) + (a?.worthALook.length ?? 0);
  const top = a?.actions.slice(0, 3) ?? [];
  const list = a?.sources ?? sources;

  const stats: [string, string, string, DashboardTarget][] = [
    ["Technical health", health.value === "—" ? "—" : `${health.value}/100`, health.note, "audit"],
    ["Clicks from Google", clicks.value, clicks.note, "analytics"],
    ["Open actions", a ? String(openCount) : "—", a ? `Last run ${formatDate(a.ranAt.slice(0, 10))}` : "No analysis yet", "actions"],
    [
      "Pages checked",
      pages ? String(pages) : "—",
      check ? `${check.found} found${check.sitemap ? " in the sitemap and links" : " from links"}` : "Home page only so far",
      "audit",
    ],
  ];

  return (
    <div className="dashboard">
      {running && (
        <p className="runBanner" role="status">
          <span className="runDot" aria-hidden /> {running}
        </p>
      )}
      <div className="measures">
        {stats.map(([label, value, hint, target]) => (
          <button key={label} onClick={() => open(target)}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{hint}</small>
          </button>
        ))}
      </div>
      <div className="focusGrid">
        <section>
          <h2>Do these first</h2>
          {!a ? (
            <>
              <p className="wsMuted">
                {running
                  ? "Your ranked list appears here when the analysis finishes."
                  : "Seofonic checks your website, reads the sources you’ve connected and ranks what to fix."}
              </p>
              {canRun && !running && (
                <button className="wsBtn wsBtn--primary" onClick={onRun}>
                  Check the site and run the analysis
                </button>
              )}
            </>
          ) : top.length === 0 ? (
            <p className="wsMuted">Nothing to fix from the data Seofonic has. Connect more sources to check more.</p>
          ) : (
            top.map((r) => (
              <button key={r.id} onClick={() => open("actions")}>
                <small>
                  {r.blocker ? "Blocks search · " : ""}
                  {CONFIDENCE[r.confidence]} · fix by {formatDate(r.fixBy)}
                </small>
                {r.title}
              </button>
            ))
          )}
          {a && openCount > top.length && (
            <button className="reportLink" onClick={() => open("actions")}>
              See all {openCount} actions
            </button>
          )}
        </section>
        <section>
          <h2>Data sources</h2>
          <ul className="sourceMini">
            {list.map((s) => (
              <li key={s.source} data-status={s.status}>
                <span>{SOURCE_NAMES[s.source]}</span>
                <b>{STATUS_WORD[s.status]}</b>
              </li>
            ))}
          </ul>
          <button className="reportLink" onClick={() => open("integrations")}>
            Manage connections
          </button>
        </section>
      </div>
    </div>
  );
}
