"use client";

import "./competitors.css";
import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { aiPresence, COMPETITOR_LIMIT, COMPETITOR_PAGE_LIMIT } from "@/lib/competitors/compare";
import type { Competitor, CompetitorComparison, SiteStructure, WorkspaceState } from "@/lib/types";

type Patch = Pick<WorkspaceState, "competitors" | "serpCheck">;

const KIND: Record<Competitor["type"], string> = {
  business: "Competes for the sale",
  serp: "Competes for the click",
};
const MARKETS: [string, string][] = [
  ["IN", "India"],
  ["US", "United States"],
  ["GB", "United Kingdom"],
  ["CA", "Canada"],
  ["AU", "Australia"],
];

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const path = (url: string) => {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
};
const pct = (n: number | null) => (n === null ? "Unknown" : n + "%");
const num = (n: number | null) => (n === null ? "Unknown" : String(n));
const llms = (v: SiteStructure["llmsTxt"]) => (v === "pass" ? "Yes" : v === "fail" ? "No" : "Unknown");

export function CompetitorsModule({
  state,
  workspaceId,
  readOnly,
  serpEnabled,
  busy,
  onState,
  onAddKeyword,
}: {
  state: WorkspaceState;
  workspaceId: string;
  readOnly: boolean;
  /** Whether DataForSEO's keys are set, so search results can be looked up. */
  serpEnabled: boolean;
  busy: boolean;
  onState: (patch: Patch) => void;
  onAddKeyword: (topic: string) => void;
}) {
  const [domain, setDomain] = useState("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Competitor["type"]>("business");
  const [working, setWorking] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);
  const [country, setCountry] = useState(state.serpCheck?.country ?? state.discovery?.country ?? "");
  const list = state.competitors ?? [];
  const full = list.length >= COMPETITOR_LIMIT;

  async function call(body: Record<string, unknown>, label: string, ok?: string) {
    setWorking(label);
    setMessage(null);
    try {
      const res = await fetch("/api/competitors", {
        method: "POST",
        headers: { "x-workspace": workspaceId, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage({ text: data.error ?? "That didn’t work. Please try again.", bad: true });
        return false;
      }
      onState({ competitors: data.competitors ?? [], serpCheck: data.serpCheck ?? undefined });
      if (ok) setMessage({ text: ok });
      return true;
    } catch {
      setMessage({ text: "Couldn’t reach your workspace. Please try again.", bad: true });
      return false;
    } finally {
      setWorking(null);
    }
  }

  const saved = new Set(state.keywords.map((k) => k.keyword.trim().toLowerCase()));
  const tracked = new Set(list.map((c) => c.domain));
  const disabled = readOnly || busy || !!working;

  return (
    <div className="cmpDesk">
      <section className="contentSection">
        <h2>
          Your competitors <span className="wsMuted">{list.length} of {COMPETITOR_LIMIT}</span>
        </h2>
        <p className="wsMuted">
          Add a business you compete with for customers, or a guide or directory that competes with you for clicks.
          Seofonic reads up to {COMPETITOR_PAGE_LIMIT} of its public pages and compares their topics, structure and
          schema with your latest website check. It never copies their text.
        </p>
        {!readOnly && (
          <form
            className="cmpForm"
            onSubmit={(e) => {
              e.preventDefault();
              void call({ action: "add", domain, name: name.trim() || undefined, type: kind }, "add").then(
                (ok) => ok && (setDomain(""), setName("")),
              );
            }}
          >
            <input
              aria-label="Competitor website"
              placeholder="Their website, such as rival.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
            />
            <input
              aria-label="Name customers know them by"
              placeholder="Name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <select aria-label="Kind of competitor" value={kind} onChange={(e) => setKind(e.target.value as Competitor["type"])}>
              <option value="business">{KIND.business}</option>
              <option value="serp">{KIND.serp}</option>
            </select>
            <button className="wsBtn wsBtn--primary" disabled={disabled || full || domain.trim().length < 3}>
              <Plus size={14} /> {working === "add" ? "Adding…" : "Add competitor"}
            </button>
          </form>
        )}
        {full && !readOnly && <p className="wsMuted">That’s the most one website can track. Remove one to add another.</p>}
        {message && (
          <p className={message.bad ? "actionError" : "wsMuted"} role={message.bad ? "alert" : "status"}>
            {message.text}
          </p>
        )}
        {!list.length && (
          <p>
            No competitors yet. The name you add is also what the AI SEO answers look for, so use the name customers
            know them by.
          </p>
        )}
      </section>

      {list.map((c) => (
        <CompetitorCard
          key={c.id}
          competitor={c}
          state={state}
          readOnly={readOnly}
          disabled={disabled}
          working={working}
          saved={saved}
          onCompare={() => void call({ action: "compare", id: c.id }, "compare-" + c.id)}
          onRemove={() => void call({ action: "remove", id: c.id }, "remove-" + c.id, `Removed ${c.name}.`)}
          onKind={(type) => void call({ action: "update", id: c.id, type }, "kind-" + c.id)}
          onAddKeyword={onAddKeyword}
        />
      ))}

      <section className="contentSection">
        <h2>Who ranks for your keywords</h2>
        <p className="wsMuted">
          The sites in Google’s top 10 for your most searched saved keywords, read from DataForSEO’s live search
          results. These are your search competitors: some sell what you sell, others are guides and directories.
        </p>
        {!serpEnabled ? (
          <p>
            Not switched on. This check needs a licensed search results source: add <code>DATAFORSEO_LOGIN</code> and{" "}
            <code>DATAFORSEO_PASSWORD</code> in Vercel and redeploy. Until then nothing is looked up here, so no
            rankings are shown.
          </p>
        ) : (
          <>
            {!readOnly && (
              <div className="cmpForm">
                <select aria-label="Market" value={country} onChange={(e) => setCountry(e.target.value)}>
                  <option value="">Market from your business details</option>
                  {MARKETS.map(([code, label]) => (
                    <option key={code} value={code}>
                      {label} · English
                    </option>
                  ))}
                </select>
                <button
                  className="wsBtn"
                  disabled={disabled || !state.keywords.length}
                  onClick={() => void call({ action: "serp", country: country || undefined }, "serp")}
                >
                  <RefreshCw size={14} /> {working === "serp" ? "Looking up…" : state.serpCheck ? "Check again" : "Check the top 10"}
                </button>
              </div>
            )}
            <p className="wsMuted">
              Each check looks up up to 5 saved keywords, and each keyword is one paid DataForSEO request.
              {!state.keywords.length && " Save keywords in Keywords first."}
            </p>
          </>
        )}
        {state.serpCheck && <SerpResults check={state.serpCheck} tracked={tracked} disabled={disabled || full} readOnly={readOnly}
          onTrack={(d) => void call({ action: "add", domain: d, type: "serp", source: "serp_check" }, "add", `Added ${d}. Compare it to see its topics.`)} />}
      </section>
    </div>
  );
}

function CompetitorCard({
  competitor: c,
  state,
  readOnly,
  disabled,
  working,
  saved,
  onCompare,
  onRemove,
  onKind,
  onAddKeyword,
}: {
  competitor: Competitor;
  state: WorkspaceState;
  readOnly: boolean;
  disabled: boolean;
  working: string | null;
  saved: Set<string>;
  onCompare: () => void;
  onRemove: () => void;
  onKind: (type: Competitor["type"]) => void;
  onAddKeyword: (topic: string) => void;
}) {
  const cmp = c.comparison;
  const ai = aiPresence(state, c);
  return (
    <section className="contentSection cmpCard">
      <header className="cmpHead">
        <div>
          <h2>{c.name}</h2>
          <p className="wsMuted">
            {c.domain} · {KIND[c.type]} · added {day(c.addedAt)}
            {c.source === "serp_check" ? " from search results" : ""}
          </p>
        </div>
        {!readOnly && (
          <div className="cmpActions">
            <button className="wsBtn wsBtn--primary" disabled={disabled} onClick={onCompare}>
              <RefreshCw size={14} className={working === "compare-" + c.id ? "animate-spin" : undefined} />{" "}
              {working === "compare-" + c.id ? "Reading their pages…" : cmp ? "Compare again" : "Compare"}
            </button>
            <select
              aria-label={"Kind of competitor for " + c.name}
              value={c.type}
              disabled={disabled}
              onChange={(e) => onKind(e.target.value as Competitor["type"])}
            >
              <option value="business">{KIND.business}</option>
              <option value="serp">{KIND.serp}</option>
            </select>
            <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={onRemove} aria-label={"Remove " + c.name}>
              <Trash2 size={14} /> Remove
            </button>
          </div>
        )}
      </header>

      {!cmp && <p>Not compared yet. Compare reads their public pages; it takes up to a minute.</p>}
      {cmp?.status === "failed" && (
        <p className="actionError" role="alert">
          The check on {day(cmp.checkedAt)} didn’t finish. {cmp.message}
        </p>
      )}
      {cmp?.status === "done" && (
        <Comparison cmp={cmp} saved={saved} readOnly={readOnly} disabled={disabled} onAddKeyword={onAddKeyword} />
      )}

      <p className="wsMuted">
        {ai
          ? `AI answers saved in this workspace: ${c.name} is named in ${ai.mentioned} of ${ai.answers} and its site cited in ${ai.cited}. Your business is named in ${ai.youMentioned} and cited in ${ai.youCited}.`
          : "No AI answers sampled yet, so how often AI tools name them is unknown. Sample answers in AI SEO."}
      </p>
    </section>
  );
}

function Comparison({
  cmp,
  saved,
  readOnly,
  disabled,
  onAddKeyword,
}: {
  cmp: CompetitorComparison;
  saved: Set<string>;
  readOnly: boolean;
  disabled: boolean;
  onAddKeyword: (topic: string) => void;
}) {
  const gaps = cmp.pages.filter((p) => p.topic && p.covered === false);
  const you = cmp.you;
  const rows: [string, string, string][] = [
    ["Pages read", String(cmp.them.pages), you ? String(you.pages) : "Unknown"],
    ["Words on a typical page", num(cmp.them.medianWords), you ? num(you.medianWords) : "Unknown"],
    ["Pages with schema", pct(cmp.them.withSchema), you ? pct(you.withSchema) : "Unknown"],
    ["Pages with a meta description", pct(cmp.them.withMetaDescription), you ? pct(you.withMetaDescription) : "Unknown"],
    ["Pages with one main heading", pct(cmp.them.withOneH1), you ? pct(you.withOneH1) : "Unknown"],
    ["Pages readable without JavaScript", pct(cmp.them.readableWithoutJs), you ? pct(you.readableWithoutJs) : "Unknown"],
    ["Internal links on a typical page", num(cmp.them.medianInternalLinks), you ? num(you.medianInternalLinks) : "Unknown"],
    ["llms.txt", llms(cmp.them.llmsTxt), you ? llms(you.llmsTxt) : "Unknown"],
  ];
  return (
    <>
      <p className="wsMuted">
        Checked {day(cmp.checkedAt)}: {cmp.them.pages} pages read of {cmp.pagesFound ?? cmp.them.pages} found
        {cmp.pagesSkipped ? `, ${cmp.pagesSkipped} not read` : ""}. Topics come from each page’s main heading or
        title; a topic counts as yours when one of your checked pages has those words in its title or headings.
      </p>
      <div className="cmpFigures">
        <div>
          <span>Topics on their pages</span>
          <b>{cmp.topics.theirs}</b>
        </div>
        <div>
          <span>You also cover</span>
          <b>
            {cmp.topics.shared === null
              ? "Unknown"
              : `${cmp.topics.shared}${cmp.overlapPercent === null ? "" : ` (${cmp.overlapPercent}%)`}`}
          </b>
        </div>
        <div>
          <span>Topics you don’t have a page for</span>
          <b>{cmp.topics.shared === null ? "Unknown" : gaps.length}</b>
        </div>
      </div>
      {!you && <p>Your own website hasn’t been checked yet, so nothing could be matched. Run a website check, then compare again.</p>}

      {gaps.length > 0 && (
        <div>
          <h3>Topics they cover and you don’t</h3>
          <p className="wsMuted">
            A reason to look at your own pages, not text to copy. Saving one as a keyword puts it in the 30-day plan.
          </p>
          <ul className="cmpGaps">
            {gaps.map((p) => {
              const have = saved.has(p.topic.trim().toLowerCase());
              return (
                <li key={p.url}>
                  <div>
                    <b>{p.topic}</b>
                    <a className="wsMuted" href={p.url} target="_blank" rel="noopener noreferrer nofollow">
                      {path(p.url)}
                    </a>
                  </div>
                  {!readOnly && (
                    <button className="wsBtn wsBtn--quiet" disabled={disabled || have} onClick={() => onAddKeyword(p.topic)}>
                      {have ? "Saved as keyword" : "Save as keyword"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="tableWrap">
        <table className="cmpTable">
          <thead>
            <tr>
              <th>Measure</th>
              <th>Them</th>
              <th>You</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, them, yours]) => (
              <tr key={label}>
                <td>{label}</td>
                <td>{them}</td>
                <td>{yours}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p>
        <b>Schema on their pages:</b> {cmp.them.schemaTypes.length ? cmp.them.schemaTypes.join(", ") : "none found"}.
        {you &&
          (cmp.schemaTheyHave.length
            ? ` Not on any of your checked pages: ${cmp.schemaTheyHave.join(", ")}.`
            : " You have every type they use.")}
      </p>

      <details>
        <summary>Every page read ({cmp.pages.length})</summary>
        <ul className="cmpPages">
          {cmp.pages.map((p) => (
            <li key={p.url}>
              <a href={p.url} target="_blank" rel="noopener noreferrer nofollow">
                {path(p.url)}
              </a>{" "}
              · {p.topic || "no topic (a page like Contact or a repeat)"} · {p.words} words
              {p.covered === true && p.coveredBy ? ` · yours: ${path(p.coveredBy)}` : ""}
              {p.covered === false ? " · not on your site" : ""}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

function SerpResults({
  check,
  tracked,
  disabled,
  readOnly,
  onTrack,
}: {
  check: NonNullable<WorkspaceState["serpCheck"]>;
  tracked: Set<string>;
  disabled: boolean;
  readOnly: boolean;
  onTrack: (domain: string) => void;
}) {
  const market = MARKETS.find(([code]) => code === check.country)?.[1] ?? check.country;
  return (
    <>
      <p className="wsMuted">
        Checked {day(check.checkedAt)} in {market} for {check.keywords.length} keyword
        {check.keywords.length === 1 ? "" : "s"}: {check.keywords.join(", ")}.
        {check.failed.length > 0 && ` Not looked up: ${check.failed.map((f) => `${f.keyword} (${f.reason})`).join("; ")}.`}
      </p>
      <p>
        <b>Your positions:</b>{" "}
        {check.you.map((y) => `${y.keyword}: ${y.position === null ? "not in the top 10" : "#" + y.position}`).join(" · ")}
      </p>
      {check.domains.length ? (
        <div className="tableWrap">
          <table className="cmpTable">
            <thead>
              <tr>
                <th>Site</th>
                <th>Keywords in the top 10</th>
                <th>Best position</th>
                {!readOnly && <th />}
              </tr>
            </thead>
            <tbody>
              {check.domains.map((d) => (
                <tr key={d.domain}>
                  <td>
                    <details>
                      <summary>{d.domain}</summary>
                      <ul className="cmpPages">
                        {d.results.map((r) => (
                          <li key={r.keyword}>
                            #{r.position} for “{r.keyword}”:{" "}
                            <a href={r.url} target="_blank" rel="noopener noreferrer nofollow">
                              {r.title || path(r.url)}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                  <td>
                    {d.results.length} of {check.keywords.length}
                  </td>
                  <td>#{Math.min(...d.results.map((r) => r.position))}</td>
                  {!readOnly && (
                    <td>
                      {tracked.has(d.domain) ? (
                        <span className="wsMuted">Tracked</span>
                      ) : (
                        <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => onTrack(d.domain)}>
                          Track
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No other sites were in the results.</p>
      )}
    </>
  );
}
