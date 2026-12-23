"use client";

import { useEffect, useMemo, useState } from "react";
import type { KeywordGroup, PageMatch } from "@/lib/keywords/groups";
import type { KeywordRecord, WorkspaceState } from "@/lib/types";

interface Payload {
  groups: KeywordGroup[];
  pages: { url: string; title: string }[];
  keywords: KeywordRecord[];
}

function shortUrl(url: string) {
  try {
    const u = new URL(url);
    return u.pathname === "/" ? u.hostname.replace(/^www\./, "") + "/" : u.pathname;
  } catch {
    return url;
  }
}

/** Where the page match came from, in plain words, so a guess never reads as a fact. */
function matchLabel(m: PageMatch) {
  if (m.source === "user") return "You picked this page.";
  if (m.source === "search_console")
    return `Google showed this page for these searches${
      m.impressions ? ` (${m.impressions.toLocaleString()} impressions, Search Console)` : " (Search Console)"
    }.`;
  return `Seofonic’s suggestion from the page’s ${m.why}. Not confirmed yet.`;
}

/** PRD FR-005: saved keywords grouped by topic, each matched to the page that should rank for it. */
export function KeywordGroups({
  workspaceId,
  state,
  readOnly,
  onKeywords,
}: {
  workspaceId: string;
  state: WorkspaceState;
  readOnly: boolean;
  onKeywords: (keywords: KeywordRecord[]) => void;
}) {
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  // Fetch again whenever the keywords, their page picks or the checked pages change.
  const signature = useMemo(
    () =>
      JSON.stringify([
        state.keywords.map((k) => [k.id, k.pageChoice?.url ?? "-", k.avgMonthlySearches]),
        state.siteCheck?.checkedAt ?? "",
        state.latestAudit?.crawledAt ?? "",
        state.analysis?.ranAt ?? "",
      ]),
    [state.keywords, state.siteCheck, state.latestAudit, state.analysis],
  );

  useEffect(() => {
    if (!state.keywords.length) return;
    let live = true;
    fetch("/api/keywords/groups", { headers: { "x-workspace": workspaceId }, cache: "no-store" })
      .then(async (res) => {
        const body = await res.json();
        if (!live) return;
        if (!res.ok) setError(body.error ?? "Couldn’t group your keywords.");
        else {
          setError("");
          setData(body);
        }
      })
      .catch(() => live && setError("Couldn’t reach your workspace. Please try again."));
    return () => {
      live = false;
    };
  }, [signature, workspaceId, state.keywords.length]);

  async function pick(group: KeywordGroup, mappedUrl: string | null | "auto") {
    setSaving(group.id);
    setError("");
    try {
      const res = await fetch("/api/keywords/groups", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-workspace": workspaceId },
        body: JSON.stringify({ ids: group.keywords.map((k) => k.id), mappedUrl }),
      });
      const body = await res.json();
      if (!res.ok) return setError(body.error ?? "Couldn’t save the page. Please try again.");
      setData(body);
      onKeywords(body.keywords);
      setOpen(null);
    } catch {
      setError("Couldn’t reach your workspace. Please try again.");
    } finally {
      setSaving("");
    }
  }

  if (!state.keywords.length) return null;
  const groups = data?.groups ?? [];
  const pages = data?.pages ?? [];
  const withPage = groups.filter((g) => g.page).length;

  return (
    <section className="sheet space-y-3" aria-labelledby="kw-groups">
      <h2 id="kw-groups">Keyword groups</h2>
      <p>
        Phrases that share their main words are grouped into one topic, and each topic is matched to the page that
        should rank for it. Topics with no page go into the 30-day content plan.
      </p>
      {!data && !error && <p className="wsMuted">Grouping your keywords…</p>}
      {data && (
        <p className="wsMuted">
          {groups.length} topic{groups.length === 1 ? "" : "s"} from {state.keywords.length} keyword
          {state.keywords.length === 1 ? "" : "s"} · {withPage} with a page · {groups.length - withPage} without one
          {!pages.length && " · Run a website check to match topics to your pages."}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="divide-y divide-[var(--line)]">
        {groups.map((g) => (
          <article key={g.id} className="py-4 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-[var(--ink)]">{g.name}</h3>
              <span className="text-xs text-[var(--ink-muted)]">
                {g.keywords.length} phrase{g.keywords.length === 1 ? "" : "s"} · mostly {g.intent}
                {" · "}
                {g.knownSearches === null
                  ? "monthly searches unknown"
                  : `${g.knownSearches.toLocaleString()} estimated monthly searches, from ${g.withSearches} of ${g.keywords.length} phrases`}
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-muted)] break-words">
              {g.keywords.map((k) => k.keyword).join(" · ")}
            </p>

            <div className="mt-2 text-xs">
              {g.page ? (
                <p>
                  <strong>Page: </strong>
                  <a href={g.page.url} target="_blank" rel="noreferrer" className="underline break-all">
                    {shortUrl(g.page.url)}
                  </a>{" "}
                  <span className="text-[var(--ink-muted)]">{matchLabel(g.page)}</span>
                </p>
              ) : (
                <p>
                  <strong>No page yet. </strong>
                  <span className="text-[var(--ink-muted)]">
                    {g.userSaidNoPage
                      ? "You said no page covers this topic, so it goes into the 30-day plan."
                      : pages.length
                        ? "No checked page has these words in its title, main heading or web address."
                        : "No website check yet."}
                  </span>
                </p>
              )}
              {g.suggestion && (
                <p className="text-[var(--ink-muted)]">
                  By its wording, {shortUrl(g.suggestion.url)} also fits this topic.
                </p>
              )}
              {g.otherGooglePages.length > 0 && (
                <p className="text-[var(--ink-muted)]">
                  Google also showed{" "}
                  {g.otherGooglePages
                    .map((p) => `${shortUrl(p.url)} (${p.impressions.toLocaleString()} impressions)`)
                    .join(", ")}{" "}
                  for these searches. When two pages share one topic they can hold each other back; picking one
                  page for it helps.
                </p>
              )}
            </div>

            {!readOnly && pages.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {g.page && g.page.source !== "user" && (
                  <button className="wsBtn" disabled={!!saving} onClick={() => pick(g, g.page!.url)}>
                    {saving === g.id ? "Saving…" : "Use this page"}
                  </button>
                )}
                {open === g.id ? (
                  <select
                    className="rounded-lg border border-[var(--line)] p-2 text-xs"
                    aria-label={`Page for ${g.name}`}
                    disabled={!!saving}
                    defaultValue=""
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v) void pick(g, v === "none" ? null : v);
                    }}
                  >
                    <option value="" disabled>
                      Pick a page
                    </option>
                    <option value="none">No page covers this yet</option>
                    {pages.map((p) => (
                      <option key={p.url} value={p.url}>
                        {shortUrl(p.url)}
                        {p.title ? ` · ${p.title.slice(0, 60)}` : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <button className="text-xs underline" disabled={!!saving} onClick={() => setOpen(g.id)}>
                    {g.page ? "Choose another page" : "Choose a page"}
                  </button>
                )}
                {(g.page?.source === "user" || g.userSaidNoPage) && (
                  <button className="text-xs underline" disabled={!!saving} onClick={() => pick(g, "auto")}>
                    Undo my pick
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
