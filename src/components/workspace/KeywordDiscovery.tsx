"use client";

import { useState } from "react";
import type { WorkspaceState } from "@/lib/types";

type Result = Pick<WorkspaceState, "keywords" | "discovery">;
export function KeywordDiscovery({ workspaceId, state, onChange, disabled }: {
  workspaceId: string;
  state: WorkspaceState;
  onChange: (result: Result) => void;
  disabled: boolean;
}) {
  const [country, setCountry] = useState(state.discovery?.country ?? "");
  const [selected, select] = useState<string[]>([]);
  const [running, setRunning] = useState("");
  const [message, setMessage] = useState("");
  const report = state.discovery;
  const saved = new Set(state.keywords.map(k => k.keyword.trim().toLowerCase()));
  const items = report?.items.filter(k => !saved.has(k.keyword.trim().toLowerCase())) ?? [];
  const ids = items.filter(k => selected.includes(k.id)).map(k => k.id);

  async function run(action: "discover" | "save") {
    setRunning(action);
    setMessage("");
    try {
      const res = await fetch("/api/keywords/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-workspace": workspaceId },
        body: JSON.stringify(action === "save" ? { action, ids } : { action, country }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage(data.error ?? "Please try again.");
      onChange({ keywords: data.keywords, discovery: data.discovery });
      select([]);
      if (action === "save") setMessage("Your selected phrases are in the keyword list.");
    } catch {
      setMessage("Couldn’t reach your workspace. Please try again.");
    } finally {
      setRunning("");
    }
  }

  return (
    <section className="sheet space-y-3">
      <h2>Find keywords for your website</h2>
      <p>Start with your page titles, headings and available Search Console queries. Review the suggestions before adding them.</p>
      <fieldset disabled={!!running || disabled} className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select className="rounded-lg border border-[var(--line)] p-2 text-sm" aria-label="Target market" value={country} onChange={e => setCountry(e.target.value)}>
            <option value="">Use my website data only</option>
            <option value="IN">India · English</option>
            <option value="US">United States · English</option>
            <option value="GB">United Kingdom · English</option>
            <option value="CA">Canada · English</option>
            <option value="AU">Australia · English</option>
          </select>
          <button className="wsBtn" onClick={() => run("discover")}>{running === "discover" ? "Finding phrases…" : "Find keywords"}</button>
        </div>
        {report && <p className="wsMuted">{report.note} Last checked {report.createdAt.slice(0, 10)}.</p>}
        {report && !items.length && <p>No new phrases. Check more pages or try another market.</p>}
        {!!items.length && <>
          <div className="max-h-96 overflow-auto divide-y divide-[var(--line)]">
            {items.map(k => <label key={k.id} className="flex items-start gap-3 py-3 text-sm">
              <input type="checkbox" className="mt-1" checked={selected.includes(k.id)}
                onChange={e => select(e.target.checked ? [...selected, k.id] : selected.filter(id => id !== k.id))} />
              <span className="min-w-0 break-words">
                <strong>{k.keyword}</strong>
                <span className="block text-xs">{k.cluster} · {k.tailType} · {k.intent}</span>
                <span className="block text-xs">{k.mappedUrl ?? "No matching page in the current check"}</span>
                {k.organicDifficultyEstimate != null && <span className="block text-xs">SEO difficulty {k.organicDifficultyEstimate}/100</span>}
                <span className="block text-xs">{k.avgMonthlySearches == null ? "Monthly estimate unavailable" :
                  k.avgMonthlySearches.toLocaleString() + " estimated monthly searches · Opportunity " + k.opportunityScore + "/100"}</span>
              </span>
            </label>)}
          </div>
          <button className="wsBtn" disabled={!ids.length} onClick={() => run("save")}>
            {running === "save" ? "Saving…" : "Add selected (" + ids.length + ")"}
          </button>
        </>}
      </fieldset>
      <p role="status">{message}</p>
    </section>
  );
}
