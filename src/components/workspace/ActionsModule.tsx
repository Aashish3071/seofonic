"use client";

import { useState } from "react";
import { Check, Loader2, RefreshCw, RotateCcw, X } from "lucide-react";
import type { WorkspaceState } from "@/lib/types";
import type { Analysis } from "@/lib/engine/run";
import type { Recommendation } from "@/lib/engine/recommend";
import type { Evidence, SourceState } from "@/lib/engine/model";
import { SOURCE_NAMES, describeMetric, displayable, formatDate, type Metric } from "@/lib/engine/metric";

const CONFIDENCE = { high: "High confidence", medium: "Medium confidence", low: "Low confidence" } as const;
const EFFORT = { small: "Small job", medium: "Medium job", large: "Large job" } as const;
const CHECK_LABEL: Record<NonNullable<Recommendation["check"]>["status"], string> = {
  waiting: "Waiting for new data",
  improved: "Improved",
  no_change: "No clear change",
  worse: "Worse",
  not_enough_data: "Not enough data",
  fixed: "Fixed",
  still_failing: "Still failing",
};

function evidenceLine(e: Evidence) {
  if ("metric" in e) return `${e.what}: ${describeMetric(e.metric)}`;
  return `${e.what}: ${e.fact} (${SOURCE_NAMES[e.source]}, ${formatDate(e.date)})`;
}

function gainLine(r: Recommendation) {
  const g = r.gain;
  if (g.kind === "forecast")
    return `Estimated ${g.low.toLocaleString()} to ${g.high.toLocaleString()} ${g.unit}. ${g.basis}`;
  if (g.kind === "at_stake")
    return [g, g.extra].filter(Boolean).map((x) => `${x!.what}: ${describeMetric(x!.metric)}`).join(" · ");
  return g.text;
}

function Draft({ r }: { r: Recommendation }) {
  if (!r.draft) return r.draftNote ? <p className="actionCard__note">{r.draftNote}</p> : null;
  let content = r.draft.content;
  if (r.draft.kind === "title_description") {
    try {
      const d = JSON.parse(content) as { title: string; description: string };
      content = `Title: ${d.title}\nDescription: ${d.description}`;
    } catch {}
  }
  return (
    <details className="actionCard__draft">
      <summary>{r.draft.label}{r.draft.byAi ? " (written by AI, checked by Seofonic)" : ""}</summary>
      <pre>{content}</pre>
      {r.draft.checks.length > 0 && <p className="actionCard__note">Passed: {r.draft.checks.join(" · ")}</p>}
    </details>
  );
}

function Assign({ r, busy, onAssign }: { r: Recommendation; busy: boolean; onAssign: (id: string, owner: string, fixBy: string) => void }) {
  const [owner, setOwner] = useState(r.owner);
  const [fixBy, setFixBy] = useState(r.fixBy);
  const changed = owner.trim() !== r.owner || fixBy !== r.fixBy;
  return (
    <form
      className="actionAssign"
      onSubmit={(e) => {
        e.preventDefault();
        if (changed && owner.trim()) onAssign(r.id, owner.trim(), fixBy);
      }}
    >
      <label>
        Owner
        <input value={owner} maxLength={80} onChange={(e) => setOwner(e.target.value)} />
      </label>
      <label>
        Fix by
        <input type="date" value={fixBy} onChange={(e) => setFixBy(e.target.value)} />
      </label>
      <button className="wsBtn" disabled={busy || !changed || !owner.trim()}>
        Save
      </button>
    </form>
  );
}

function ActionCard({
  r,
  busy,
  onMark,
  onAssign,
}: {
  r: Recommendation;
  busy: boolean;
  onMark?: (id: string, s: Recommendation["status"]) => void;
  onAssign?: (id: string, owner: string, fixBy: string) => void;
}) {
  return (
    <article className="taskCard actionCard" data-open={r.status === "open" || undefined}>
      <div className="taskCard__head">
        {r.blocker && <span className="pill pill--danger inline-flex rounded-full border px-2 py-0.5 text-xs font-medium">Blocks search</span>}
        <span className={`pill pill--${r.confidence === "high" ? "success" : r.confidence === "medium" ? "blue" : "neutral"} inline-flex rounded-full border px-2 py-0.5 text-xs font-medium`}>
          {CONFIDENCE[r.confidence]}
        </span>
        <span className="pill pill--neutral inline-flex rounded-full border px-2 py-0.5 text-xs font-medium">{EFFORT[r.effort]}</span>
        {r.highRisk && (
          <span className="pill pill--warn inline-flex rounded-full border px-2 py-0.5 text-xs font-medium">High-risk change</span>
        )}
        {r.check && (
          <span className="pill pill--neutral inline-flex rounded-full border px-2 py-0.5 text-xs font-medium">{CHECK_LABEL[r.check.status]}</span>
        )}
      </div>
      <h3>{r.title}</h3>
      <p className="taskCard__fix">{r.why}</p>
      <p className="actionCard__gain">{gainLine(r)}</p>
      {r.highRisk && (
        <p className="actionCard__note">
          {r.highRisk} Seofonic never makes this change itself, in any mode. Review it separately before changing your site.
        </p>
      )}
      <details className="actionCard__evidence">
        <summary>Evidence ({r.evidence.length})</summary>
        <ul>
          {r.evidence.map((e, i) => (
            <li key={i}>{evidenceLine(e)}</li>
          ))}
        </ul>
      </details>
      <Draft r={r} />
      {r.check && <p className="actionCard__note">{r.check.summary}</p>}
      {onAssign && r.status === "open" && <Assign r={r} busy={busy} onAssign={onAssign} />}
      <dl className="taskCard__meta">
        {!(onAssign && r.status === "open") && (
          <>
            <div>
              <dt>Owner</dt>
              <dd>{r.owner}</dd>
            </div>
            <div>
              <dt>{r.status === "open" ? "Fix by" : r.status === "done" ? "Done" : "Dismissed"}</dt>
              <dd>{formatDate(r.status === "open" ? r.fixBy : (r.doneAt ?? r.fixBy))}</dd>
            </div>
          </>
        )}
        <div>
          <dt>Rule</dt>
          <dd>{r.ruleId}: {r.ruleName}</dd>
        </div>
      </dl>
      {onMark && (
        <div className="taskCard__actions">
          {r.status === "open" ? (
            <>
              <button className="wsBtn wsBtn--primary" disabled={busy} onClick={() => onMark(r.id, "done")}>
                <Check size={14} /> Mark done
              </button>
              <button className="wsBtn wsBtn--quiet" disabled={busy} onClick={() => onMark(r.id, "dismissed")}>
                <X size={14} /> Dismiss
              </button>
            </>
          ) : (
            <button className="wsBtn wsBtn--quiet" disabled={busy} onClick={() => onMark(r.id, "open")}>
              <RotateCcw size={14} /> Reopen
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function sourceLine(s: SourceState) {
  if (s.status === "connected") return `Connected · read ${formatDate(s.fetchedAt.slice(0, 10))}`;
  if (s.status === "not_connected") return `Not connected. ${s.howToConnect}`;
  return s.reason;
}

function Figure({ label, m }: { label: string; m: Metric }) {
  return (
    <div className="actionFigure">
      <dt>{label}</dt>
      <dd>{displayable(m) ? describeMetric(m) : "Not available"}</dd>
    </div>
  );
}

export function ActionsModule({
  state,
  workspaceId,
  onAnalysis,
  readOnly: viewOnly = false,
  running = null,
}: {
  state: WorkspaceState;
  workspaceId: string;
  onAnalysis: (a: Analysis) => void;
  readOnly?: boolean;
  /** What the automatic check is doing now, so the button waits for it. */
  running?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const a = state.analysis;
  const readOnly = viewOnly || workspaceId === "preview";

  async function post(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-workspace": workspaceId },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(data.error ?? "The analysis didn’t finish. Try again.");
      onAnalysis(data.analysis);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const mark = readOnly ? undefined : (id: string, status: Recommendation["status"]) => post({ action: "mark", id, status });
  const assign = readOnly ? undefined : (id: string, owner: string, fixBy: string) => post({ action: "assign", id, owner, fixBy });

  const runButton = !readOnly && (
    <button className="wsBtn wsBtn--primary" disabled={busy || !!running} onClick={() => post({ action: "run" })}>
      {busy || running ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
      {a ? "Run again" : "Run the analysis"}
    </button>
  );

  if (!a)
    return (
      <div className="wsEmpty">
        <h2>No analysis yet</h2>
        <p>
          Seofonic reads your website check, Search Console, Google keyword data and AI answers, and turns them into a
          ranked list of fixes. Every number shows where it came from and whether it was measured or estimated.
        </p>
        {running && <p className="wsMuted">{running}</p>}
        <div className="actionRun">{runButton}</div>
        {error && <p className="actionError">{error}</p>}
      </div>
    );

  const skipped = a.ruleRuns.filter((r) => r.status !== "ran");
  return (
    <div className="taskBoard">
      <section>
        <div className="actionRun">
          <p className="wsMuted">
            Last run {formatDate(a.ranAt.slice(0, 10))}
            {a.window && <> · search figures for {formatDate(a.window.from)} to {formatDate(a.window.to)}</>}
          </p>
          {runButton}
        </div>
        {error && <p className="actionError">{error}</p>}
      </section>

      <section>
        <h2>
          Do these first <span>{a.actions.length}</span>
        </h2>
        {a.actions.length === 0 ? (
          <p className="wsMuted">Nothing to fix from the data Seofonic has. Connect more sources below to check more.</p>
        ) : (
          a.actions.map((r) => <ActionCard key={r.id} r={r} busy={busy} onMark={mark} onAssign={assign} />)
        )}
      </section>

      {a.worthALook.length > 0 && (
        <section>
          <h2>
            Worth a look <span>{a.worthALook.length}</span>
          </h2>
          <p className="wsMuted">These rest on estimates close to the rule’s limits, so they may not be worth doing.</p>
          {a.worthALook.map((r) => (
            <ActionCard key={r.id} r={r} busy={busy} onMark={mark} onAssign={assign} />
          ))}
        </section>
      )}

      <section>
        <h2>Scores</h2>
        <dl className="actionFigures">
          <Figure label="Technical health" m={a.scores.technicalHealth} />
          <Figure label="Clicks from Google" m={a.scores.search.clicks} />
          <Figure label="Click rate" m={a.scores.search.ctr} />
          <Figure label="Average position" m={a.scores.search.position} />
          <Figure label="Share of AI answers" m={a.scores.ai.shareOfVoice} />
          <div className="actionFigure">
            <dt>Real-visitor speed</dt>
            <dd>{a.scores.speed.note}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h2>Data sources</h2>
        <ul className="actionSources">
          {a.sources.map((s) => (
            <li key={s.source} data-status={s.status}>
              <strong>{SOURCE_NAMES[s.source]}</strong>
              <span>{sourceLine(s)}</span>
            </li>
          ))}
        </ul>
      </section>

      {skipped.length > 0 && (
        <section>
          <h2>
            Checks that couldn’t run <span>{skipped.length}</span>
          </h2>
          <ul className="actionSources">
            {skipped.map((r) => (
              <li key={r.ruleId}>
                <strong>
                  {r.ruleId}: {r.name}
                </strong>
                <span>{r.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {a.closed.length > 0 && (
        <section>
          <h2>
            Done and dismissed <span>{a.closed.length}</span>
          </h2>
          {a.closed.map((r) => (
            <ActionCard key={r.id} r={r} busy={busy} onMark={mark} onAssign={assign} />
          ))}
        </section>
      )}
    </div>
  );
}
