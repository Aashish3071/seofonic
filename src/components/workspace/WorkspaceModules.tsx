"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import type {
  AgentMode,
  ArticleState,
  SeoTaskRecord,
  TaskLifecycleState,
  WorkspaceState,
} from "@/lib/types";
import { isOpenTask } from "@/lib/tasks/fromAudit";
import { NOT_MEASURED, evaluateArticleQa } from "@/lib/content/qa";

interface ModuleProps {
  state: WorkspaceState;
  busy: boolean;
  onPatch: (payload: Record<string, unknown>) => Promise<void>;
  onRunAudit: (url: string) => Promise<void>;
  onAddKeyword: (payload: {
    keyword: string;
    avgMonthlySearches: number | null;
    organicDifficultyEstimate: number | null;
    cluster: string;
  }) => Promise<void>;
  onRerunQa: (articleId: string, bodyMarkdown?: string) => Promise<void>;
}

function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "success" | "warn" | "danger" | "blue";
}) {
  const styles = `pill pill--${tone}`;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${styles}`}
    >
      {label.replaceAll("_", " ")}
    </span>
  );
}

export function OverviewModule({ state, onPatch }: ModuleProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  return (
    <div>
      {/* Business Profile */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
          <div>
            <h2 className="text-base font-semibold">Business details</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Review each detail before using it in a draft.
            </p>
          </div>
          <StatusPill label={state.websiteDomain} tone="blue" />
        </div>

        <div className="mt-4 divide-y divide-[var(--line)]">
          {state.businessProfile.map((field) => (
            <div
              key={field.key}
              className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--ink-faint)]">
                    {field.label}
                  </span>
                  <StatusPill
                    label={field.status}
                    tone={field.status === "verified" ? "success" : "warn"}
                  />
                </div>
                {editingKey === field.key ? (
                  <div className="mt-2 flex gap-2">
                    <input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="flex-1 rounded-lg border border-[var(--line)] px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await onPatch({
                          action: "update_profile_field",
                          key: field.key,
                          value: editValue,
                          status: "verified",
                        });
                        setEditingKey(null);
                      }}
                      className="rounded-lg bg-[var(--brand)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] cursor-pointer"
                    >
                      Confirm detail
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-[var(--ink)]">{field.value}</p>
                )}
              </div>
              {editingKey !== field.key && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingKey(field.key);
                    setEditValue(field.value);
                  }}
                  className="self-start rounded-lg border border-[var(--line)] px-2.5 py-1 text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-alt)] cursor-pointer"
                >
                  Edit
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AgentModule({
  state,
  workspaceId,
}: {
  state: WorkspaceState;
  workspaceId: string;
}) {
  const [messages, setMessages] = useState<
    Array<{ role: "user" | "assistant"; text: string; provider?: string }>
  >([
    {
      role: "assistant",
      text: `Ask about the website for ${state.organizationName}. I can explain issues, suggest keywords or help review a draft.`,
      provider: "system",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  async function sendPrompt(promptText: string) {
    if (!promptText.trim() || sending) return;
    setMessages((prev) => [...prev, { role: "user", text: promptText }]);
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "x-workspace": workspaceId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: promptText }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply ?? data.error ?? "No response",
          provider: data.provider,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "The request failed. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] flex flex-col h-[560px]">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Ask about this project</h2>
        </div>
        <StatusPill label={`Mode · ${state.agentMode}`} tone="blue" />
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-2xl rounded-xl p-4 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto bg-[var(--brand)] text-[var(--bg)]"
                : "border border-[var(--line)] bg-[var(--surface-sunk)] text-[var(--ink)]"
            }`}
          >
            {m.text}
            {m.provider && m.role === "assistant" && (
              <p className="mt-2 tabular-nums text-xs text-[var(--ink-faint)]">
                source: {m.provider}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--line)] p-4 space-y-2.5">
        <div className="flex flex-wrap gap-2">
          {[
            "Summarize top audit issues & quick wins",
            "Which keyword has the highest Opportunity Score?",
            "What is awaiting my approval right now?",
          ].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendPrompt(q)}
              className="rounded-full border border-[var(--line)] bg-[var(--surface-sunk)] px-3 py-1 text-xs text-[var(--ink-muted)] hover:bg-[var(--bg-alt)] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Which draft needs attention first?"
            className="flex-1 rounded-lg border border-[var(--line)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--brand)]"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--on-accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Send
          </button>
        </form>
      </div>
    </div>
  );
}

export function AuditModule({ state, busy, onRunAudit }: ModuleProps) {
  const [targetUrl, setTargetUrl] = useState(state.websiteDomain);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold">Check a web page</h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Check a page on your website. Each problem found becomes a task,
          with an owner and a date to fix it by.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onRunAudit(targetUrl);
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            required
            aria-label="Public page address"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            className="flex-1 rounded-lg border border-[var(--line)] px-3 py-2 tabular-nums text-sm"
            placeholder="https://yourdomain.com"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-medium text-[var(--bg)] hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            Run check
          </button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <h3 className="text-sm font-semibold">Page checks</h3>
            <span className="tabular-nums text-xs text-[var(--ink-muted)]">
              Score: {state.latestAudit.healthScore}/100 (
              {state.latestAudit.unknownChecksCount} unknown)
            </span>
          </div>
          <div className="mt-3 divide-y divide-[var(--line)]">
            {state.latestAudit.checks.map((chk) => (
              <div
                key={chk.id}
                className="flex items-start justify-between gap-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-medium text-[var(--ink)]">{chk.label}</p>
                  <p className="text-[var(--ink-faint)]">{chk.evidence}</p>
                </div>
                <StatusPill
                  label={chk.status}
                  tone={
                    chk.status === "pass"
                      ? "success"
                      : chk.status === "fail"
                        ? "danger"
                        : "neutral"
                  }
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
          <h3 className="border-b border-[var(--line)] pb-3 text-sm font-semibold">
            Suggested fixes ({state.latestAudit.issues.length})
          </h3>
          {state.latestAudit.issues.length > 0 && (
            <p className="mt-3 text-xs text-[var(--ink-muted)]">
              Each fix is also in Tasks, with an owner and a date. Checking the
              page again closes the ones you’ve fixed.
            </p>
          )}
          <div className="mt-3 space-y-3">
            {state.latestAudit.issues.map((iss) => (
              <div
                key={iss.id}
                className="rounded-lg border border-[var(--line)] bg-[var(--surface-sunk)] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--ink)]">
                    {iss.title}
                  </span>
                  <StatusPill
                    label={iss.severity}
                    tone={
                      iss.severity === "critical" || iss.severity === "high"
                        ? "danger"
                        : "warn"
                    }
                  />
                </div>
                <p className="mt-1 tabular-nums text-xs text-[var(--ink-faint)] truncate">
                  {iss.url}
                </p>
                <p className="mt-2 text-[var(--ink-muted)]">{iss.fix}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function KeywordsModule({ state, busy, onAddKeyword }: ModuleProps) {
  const [kw, setKw] = useState("");
  const [vol, setVol] = useState("");
  const [diff, setDiff] = useState("");
  const cluster = "Added manually";

  return (
    <div className="space-y-6">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!kw.trim()) return;
          await onAddKeyword({
            keyword: kw,
            avgMonthlySearches: vol ? Number(vol) : null,
            organicDifficultyEstimate: diff ? Number(diff) : null,
            cluster,
          });
          setKw("");
        }}
        className="grid gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:grid-cols-5"
      >
        <input
          required
          minLength={2}
          aria-label="Search phrase"
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="Search phrase"
          className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm sm:col-span-2"
        />
        <input
          type="number"
          min={0}
          aria-label="Monthly searches"
          value={vol}
          onChange={(e) => setVol(e.target.value)}
          placeholder="Monthly searches (blank: Google fills it if connected)"
          className="rounded-lg border border-[var(--line)] px-3 py-2 tabular-nums text-sm"
        />
        <input
          type="number"
          min={0}
          max={100}
          aria-label="Difficulty from 0 to 100"
          value={diff}
          onChange={(e) => setDiff(e.target.value)}
          placeholder="Difficulty (0–100)"
          className="rounded-lg border border-[var(--line)] px-3 py-2 tabular-nums text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--on-accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Score keyword
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--line)] bg-[var(--surface-sunk)] text-[var(--ink-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Keyword & Cluster</th>
              <th className="px-4 py-3 font-medium">Tail / Intent</th>
              <th className="px-4 py-3 font-medium">Monthly Searches</th>
              <th className="px-4 py-3 font-medium">Difficulty</th>
              <th className="px-4 py-3 font-medium">Opportunity</th>
              <th className="px-4 py-3 font-medium">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {state.keywords.map((k) => (
              <tr key={k.id} className="hover:bg-[var(--surface-sunk)]">
                <td className="px-4 py-3">
                  <p className="font-medium text-[var(--ink)]">{k.keyword}</p>
                  <p className="text-xs text-[var(--ink-faint)]">{k.cluster}</p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <StatusPill label={k.tailType} />
                    <StatusPill label={k.intent} tone="blue" />
                  </div>
                </td>
                <td className="px-4 py-3 tabular-nums tabular-nums">
                  {k.avgMonthlySearches !== null
                    ? k.avgMonthlySearches.toLocaleString()
                    : "unknown"}
                  {k.source === "google_ads_keyword_planner" && (
                    <p className="text-[11px] font-normal text-[var(--ink-faint)]">
                      Google estimate
                      {k.bidLow != null && k.bidHigh != null
                        ? ` · top-of-page bid ${k.bidLow.toFixed(2)}–${k.bidHigh.toFixed(2)} (Google Ads account currency)`
                        : ""}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums tabular-nums">
                  {k.organicDifficultyEstimate !== null
                    ? `${k.organicDifficultyEstimate}/100`
                    : "unknown"}
                </td>
                <td className="px-4 py-3 tabular-nums font-semibold tabular-nums text-[var(--ink)]">
                  {k.opportunityScore}/100
                </td>
                <td className="px-4 py-3">
                  <StatusPill
                    label={k.confidence}
                    tone={
                      k.confidence === "high"
                        ? "success"
                        : k.confidence === "medium"
                          ? "warn"
                          : "danger"
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CompetitorsModule({ state }: { state: WorkspaceState }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {state.competitors.map((c) => (
        <div
          key={c.id}
          className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="tabular-nums text-sm font-semibold text-[var(--ink)]">
                {c.domain}
              </p>
              <p className="text-xs text-[var(--ink-faint)]">
                {c.type === "business"
                  ? "Business Competitor"
                  : "Search competitor"}
              </p>
            </div>
            <StatusPill label={`${c.overlapPercent}% overlap`} tone="blue" />
          </div>
          <p className="mt-4 text-xs font-medium text-[var(--ink-muted)]">
            Topics to investigate ({c.topicGapCount} total)
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-[var(--ink)]">
            {c.topMissingTopics.map((t) => (
              <li
                key={t}
                className="rounded-md bg-[var(--surface-sunk)] px-3 py-1.5 border border-[var(--line)]"
              >
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {c.observableSchema.map((s) => (
              <StatusPill key={s} label={`Schema: ${s}`} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ContentModule({
  state,
  busy,
  onPatch,
  onRerunQa,
}: ModuleProps) {
  const [selectedId, setSelectedId] = useState(state.articles[0]?.id ?? "");
  const article =
    state.articles.find((a) => a.id === selectedId) ?? state.articles[0];
  const [draftBody, setDraftBody] = useState(article?.bodyMarkdown ?? "");

  if (!article) {
    return <p className="text-sm text-[var(--ink-muted)]">No articles in pipeline.</p>;
  }
  // Scored again from the saved draft, so older drafts never show the old fixed numbers.
  const qa = evaluateArticleQa(article);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3">
        {state.articles.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => {
              if (a.id !== article.id) {
                setSelectedId(a.id);
                setDraftBody(a.bodyMarkdown);
              }
            }}
            className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
              a.id === article.id
                ? "border-[var(--brand)] bg-[var(--surface)] ring-1 ring-[var(--brand)]"
                : "border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-sunk)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <StatusPill
                label={a.state}
                tone={
                  a.state === "published"
                    ? "success"
                    : a.state === "pending approval"
                      ? "blue"
                      : "warn"
                }
              />
              <span className="tabular-nums text-xs font-semibold tabular-nums">
                Score {evaluateArticleQa(a).weightedScore}/100
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-[var(--ink)] line-clamp-2">
              {a.title}
            </p>
            <p className="mt-1 tabular-nums text-xs text-[var(--ink-faint)]">
              {a.primaryKeyword}
            </p>
          </button>
        ))}
      </div>

      <div className="space-y-5 lg:col-span-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
            <div>
              <h3 className="text-base font-semibold text-[var(--ink)]">
                {article.title}
              </h3>
              <p className="mt-1 tabular-nums text-xs text-[var(--ink-faint)]">
                /{article.slug} • {article.wordCount} words •{" "}
                {article.sources.length} attached sources
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onRerunQa(article.id, draftBody)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-alt)] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Save and review
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  !qa.passed ||
                  draftBody !== article.bodyMarkdown
                }
                onClick={() =>
                  onPatch({
                    action: "transition_article",
                    articleId: article.id,
                    state: "published" satisfies ArticleState,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--good)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve in demo
              </button>
            </div>
          </div>

          {/* Live Google SERP Preview */}
          <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
            <p className="tabular-nums text-xs uppercase tracking-wider text-[var(--ink-faint)]">
              Search preview
            </p>
            <p className="mt-1.5 text-xs text-[var(--good)] tabular-nums">
              {state.websiteDomain}/blog/{article.slug}
            </p>
            <p className="mt-0.5 text-base font-medium text-[var(--brand)] hover:underline">
              {article.seoTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              {article.metaDescription}
            </p>
          </div>

          {/* QA Gate Breakdown */}
          <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--surface-sunk)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ink)]">
                Draft review · 85/100 and no blocking issues required
              </span>
              <StatusPill
                label={
                  qa.passed
                    ? `PASSED (${qa.weightedScore}/100)`
                    : `BLOCKED (${qa.weightedScore}/100)`
                }
                tone={qa.passed ? "success" : "danger"}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              <div>Relevance to the search: {qa.relevance}</div>
              <div>
                Readability:{" "}
                {qa.readability === null ? "Not measured (draft too short)" : qa.readability}
              </div>
              <div>On-page SEO: {qa.onPageSeo}</div>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">
              The score uses these three measured parts. Not measured yet, so a
              person checks them before the draft is ready:
            </p>
            <ul className="mt-1 space-y-0.5 text-xs text-[var(--ink-muted)]">
              <li>Evidence: {NOT_MEASURED.factualEvidence}</li>
              <li>Search intent: {NOT_MEASURED.intent}</li>
              <li>Originality: {NOT_MEASURED.originality}</li>
            </ul>
            {qa.hardFailures.length > 0 && (
              <div className="mt-3 rounded-md ws-alert p-2.5 text-xs">
                <p className="font-semibold">Needs attention</p>
                {qa.hardFailures.map((hf) => (
                  <p key={hf}>• {hf}</p>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold text-[var(--ink-muted)]">Edit draft</p>
            <textarea
              aria-label="Article draft"
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              rows={12}
              className="mt-2 w-full rounded-lg border border-[var(--line)] bg-[var(--surface-sunk)] p-4 text-xs leading-relaxed tabular-nums text-[var(--ink)] focus:outline-none focus:border-[var(--brand)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CalendarModule({ state }: { state: WorkspaceState }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
      <h2 className="text-base font-semibold">Publishing schedule</h2>
      <div className="mt-4 divide-y divide-[var(--line)]">
        {state.articles.map((a) => (
          <div
            key={a.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm"
          >
            <div>
              <p className="font-medium text-[var(--ink)]">{a.title}</p>
              <p className="tabular-nums text-xs text-[var(--ink-faint)]">
                Target date: {a.scheduledDate ?? "Unscheduled"} • Keyword:{" "}
                {a.primaryKeyword}
              </p>
            </div>
            <StatusPill
              label={a.state}
              tone={a.state === "published" ? "success" : "blue"}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const LIFECYCLE_LABEL: Partial<Record<TaskLifecycleState, string>> = {
  queued: "To do",
  monitoring: "Done, waiting for the next check",
  executed_verified: "Fixed",
  cancelled: "Dismissed",
  awaiting_approval: "Needs your approval",
  rejected: "Rejected",
  rollback: "Undone",
};

function formatDue(date: string | undefined) {
  if (!date) return "No date";
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function TaskCard({
  task,
  busy,
  onPatch,
}: {
  task: SeoTaskRecord;
  busy: boolean;
  onPatch: ModuleProps["onPatch"];
}) {
  const [editing, setEditing] = useState(false);
  const [owner, setOwner] = useState(task.owner ?? "You");
  const [due, setDue] = useState(task.dueDate ?? "");
  const today = new Date().toISOString().slice(0, 10);
  const open = isOpenTask(task);
  const late = open && task.dueDate !== undefined && task.dueDate < today;
  const move = (lifecycle: TaskLifecycleState) =>
    onPatch({ action: "transition_task", taskId: task.id, lifecycle });

  return (
    <article className="taskCard" data-open={open || undefined}>
      <div className="taskCard__head">
        <StatusPill
          label={LIFECYCLE_LABEL[task.lifecycle] ?? task.lifecycle}
          tone={
            task.lifecycle === "executed_verified"
              ? "success"
              : task.lifecycle === "monitoring"
                ? "blue"
                : open
                  ? "warn"
                  : "neutral"
          }
        />
        {task.severity && (
          <StatusPill
            label={task.severity + " priority"}
            tone={
              task.severity === "critical" || task.severity === "high"
                ? "danger"
                : "neutral"
            }
          />
        )}
      </div>
      <h3>{task.title}</h3>
      {task.fix && <p className="taskCard__fix">{task.fix}</p>}
      <p className="taskCard__evidence">
        Found: {task.evidence}
        {task.targetUrl && <> · {task.targetUrl}</>}
      </p>
      {editing ? (
        <form
          className="taskCard__edit"
          onSubmit={async (e) => {
            e.preventDefault();
            await onPatch({
              action: "update_task",
              taskId: task.id,
              owner: owner.trim() || "You",
              ...(due ? { dueDate: due } : {}),
            });
            setEditing(false);
          }}
        >
          <label>
            Owner
            <input
              value={owner}
              maxLength={80}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="A name or a role"
            />
          </label>
          <label>
            Fix by
            <input
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </label>
          <button type="submit" className="wsBtn wsBtn--primary" disabled={busy}>
            Save
          </button>
          <button
            type="button"
            className="wsBtn"
            onClick={() => setEditing(false)}
          >
            Cancel
          </button>
        </form>
      ) : (
        <dl className="taskCard__meta">
          <div>
            <dt>Owner</dt>
            <dd>{task.owner ?? "Not set"}</dd>
          </div>
          <div>
            <dt>Fix by</dt>
            <dd data-late={late || undefined}>
              {formatDue(task.dueDate)}
              {late && " (overdue)"}
            </dd>
          </div>
          <div>
            <dt>Effort</dt>
            <dd>{task.effort}</dd>
          </div>
        </dl>
      )}
      {!editing && (
        <div className="taskCard__actions">
          {open && task.sourceIssueId && (
            <>
              <button
                type="button"
                className="wsBtn wsBtn--primary"
                disabled={busy}
                onClick={() => move("monitoring")}
              >
                <CheckCircle2 className="h-4 w-4" /> Mark done
              </button>
              <button
                type="button"
                className="wsBtn"
                onClick={() => setEditing(true)}
              >
                Change owner or date
              </button>
              <button
                type="button"
                className="wsBtn wsBtn--quiet"
                disabled={busy}
                onClick={() => move("cancelled")}
              >
                Dismiss
              </button>
            </>
          )}
          {(task.lifecycle === "monitoring" ||
            task.lifecycle === "cancelled") && (
            <button
              type="button"
              className="wsBtn"
              disabled={busy}
              onClick={() => move("queued")}
            >
              Reopen
            </button>
          )}
          {task.lifecycle === "awaiting_approval" && (
            <>
              <button
                type="button"
                className="wsBtn wsBtn--primary"
                disabled={busy}
                onClick={() => move("executed_verified")}
              >
                Approve in demo
              </button>
              <button
                type="button"
                className="wsBtn"
                disabled={busy}
                onClick={() => move("rejected")}
              >
                Reject
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

export function TasksModule({ state, busy, onPatch }: ModuleProps) {
  const open = state.tasks
    .filter(isOpenTask)
    .sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
  const closed = state.tasks.filter((task) => !isOpenTask(task));
  if (state.tasks.length === 0)
    return (
      <div className="wsEmpty">
        <h2>No tasks yet</h2>
        <p>
          Run a website check. Each problem it finds becomes a task here, with
          an owner and a date to fix it by.
        </p>
      </div>
    );
  return (
    <div className="taskBoard">
      <section>
        <h2>
          To do <span>{open.length}</span>
        </h2>
        {open.length === 0 ? (
          <p className="wsMuted">Nothing open. Every finding is fixed or dismissed.</p>
        ) : (
          open.map((task) => (
            <TaskCard key={task.id} task={task} busy={busy} onPatch={onPatch} />
          ))
        )}
      </section>
      {closed.length > 0 && (
        <section>
          <h2>
            Done and dismissed <span>{closed.length}</span>
          </h2>
          {closed.map((task) => (
            <TaskCard key={task.id} task={task} busy={busy} onPatch={onPatch} />
          ))}
        </section>
      )}
    </div>
  );
}

export function AnalyticsModule({ state }: { state: WorkspaceState }) {
  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        <div className="border-b border-[var(--line)] px-5 py-4">
          <h2 className="text-sm font-semibold">Search results</h2>
          <p className="text-xs text-[var(--ink-faint)]">
            Note: Average position reflects aggregated Search Console data, not
            exact live ranking.
          </p>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--line)] bg-[var(--surface-sunk)] text-[var(--ink-muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Query</th>
              <th className="px-4 py-3 font-medium">Page</th>
              <th className="px-4 py-3 font-medium">Clicks</th>
              <th className="px-4 py-3 font-medium">Impressions</th>
              <th className="px-4 py-3 font-medium">CTR</th>
              <th className="px-4 py-3 font-medium">Avg Pos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {state.gscMetrics.map((row, i) => (
              <tr key={i} className="hover:bg-[var(--surface-sunk)]">
                <td className="px-4 py-3 font-medium">
                  {row.query} {row.branded && <StatusPill label="branded" />}
                </td>
                <td className="px-4 py-3 tabular-nums text-[var(--ink-muted)]">
                  {row.page}
                </td>
                <td className="px-4 py-3 tabular-nums tabular-nums">
                  {row.clicks}
                </td>
                <td className="px-4 py-3 tabular-nums tabular-nums">
                  {row.impressions.toLocaleString()}
                </td>
                <td className="px-4 py-3 tabular-nums tabular-nums">
                  {row.ctr}%
                </td>
                <td className="px-4 py-3 tabular-nums tabular-nums">
                  {row.position}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <h3 className="text-sm font-semibold">Suggested updates</h3>
        <div className="mt-3 space-y-3">
          {state.recommendations.map((rec) => (
            <div
              key={rec.id}
              className="rounded-lg border border-[var(--line)] bg-[var(--surface-sunk)] p-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <StatusPill label={rec.triggerType} tone="warn" />
                <span className="tabular-nums text-[var(--ink-faint)]">
                  cooldown until {rec.cooldownUntil}
                </span>
              </div>
              <p className="mt-2 font-semibold text-[var(--ink)]">
                {rec.recommendedAction}
              </p>
              <p className="mt-1 text-[var(--ink-muted)]">Evidence: {rec.evidence}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function IntegrationsModule({ state, busy, onPatch }: ModuleProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {state.integrations.map((intg) => (
        <div
          key={intg.id}
          className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">
                {intg.name}
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                {intg.accessLevel}
              </p>
            </div>
            <StatusPill
              label={intg.connected ? "Enabled in demo" : "Off in demo"}
              tone={intg.connected ? "success" : "neutral"}
            />
          </div>
          {intg.quotaDailyLimit && (
            <div className="mt-3 rounded-lg bg-[var(--surface-sunk)] p-2.5 text-xs tabular-nums text-[var(--ink-muted)]">
              Sample daily usage · {intg.quotaUsedToday} /{" "}
              {intg.quotaDailyLimit} ops
            </div>
          )}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-xs text-[var(--ink-faint)]">
              {intg.lastSyncedAt
                ? `Sample sync date · ${intg.lastSyncedAt.slice(0, 10)}`
                : "No sample sync"}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                onPatch({
                  action: "toggle_integration",
                  integrationId: intg.id,
                })
              }
              className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-alt)] cursor-pointer"
            >
              {intg.connected ? "Turn off" : "Enable in demo"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function SettingsModule({ state, busy, onPatch }: ModuleProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <h2 className="text-base font-semibold">Review preferences</h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          High-risk changes (redirects, canonicals, robots, deletions) always
          require explicit approval regardless of mode.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["advisory", "supervised", "autonomous"] as AgentMode[]).map(
            (mode) => (
              <button
                key={mode}
                type="button"
                disabled={busy}
                onClick={() =>
                  onPatch({ action: "set_agent_mode", agentMode: mode })
                }
                className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                  state.agentMode === mode
                    ? "border-[var(--brand)] bg-[var(--brand-soft)] ring-1 ring-[var(--brand)]"
                    : "border-[var(--line)] bg-[var(--surface-sunk)] hover:bg-[var(--surface)]"
                }`}
              >
                <p className="text-sm font-semibold capitalize">{mode}</p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {mode === "advisory"
                    ? "Suggest changes for your review."
                    : mode === "supervised"
                      ? "Ask for approval before publishing."
                      : "Preview pre-approved edits in the demo."}
                </p>
              </button>
            ),
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Workspace trial</h3>
            <p className="text-xs text-[var(--ink-muted)]">One website, shared only with people you invite</p>
          </div>
          <a
            href="/pricing"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand)] hover:underline"
          >
            Compare Plans
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-[var(--ink-faint)]">
          <ShieldAlert className="h-4 w-4 text-[var(--good)]" />
          Your trial ends automatically. No payment is taken.
        </div>
      </div>
    </div>
  );
}
