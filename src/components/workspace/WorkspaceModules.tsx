"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type {
  AgentMode,
  ArticleState,
  TaskLifecycleState,
  WorkspaceState,
} from "@/lib/types";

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
  const styles = {
    neutral: "bg-[#F4F4F5] text-[#52525B] border-[#E4E4E7]",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warn: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    blue: "bg-blue-50 text-[#1D4ED8] border-blue-200",
  }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${styles}`}
    >
      {label}
    </span>
  );
}

export function OverviewModule({ state, onPatch }: ModuleProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const openIssues = state.latestAudit.issues.filter((i) => i.status === "open").length;
  const pendingTasks = state.tasks.filter((t) => t.lifecycle === "awaiting_approval").length;
  const totalImpressions = state.gscMetrics.reduce((s, r) => s + r.impressions, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-medium text-[#71717A]">Technical Health</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {state.latestAudit.healthScore}
            <span className="text-sm font-normal text-[#71717A]">/100</span>
          </p>
          <p className="mt-1 text-xs text-[#52525B]">{openIssues} open audit issues</p>
        </div>
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-medium text-[#71717A]">Tracked Keywords</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{state.keywords.length}</p>
          <p className="mt-1 text-xs text-[#52525B]">Google Ads Explorer + GSC</p>
        </div>
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-medium text-[#71717A]">Pending Approvals</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">{pendingTasks}</p>
          <p className="mt-1 text-xs text-[#52525B]">Mode: {state.agentMode}</p>
        </div>
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <p className="text-xs font-medium text-[#71717A]">28d Impressions (GSC)</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {totalImpressions.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#52525B]">
            Articles: {state.monthlyArticlesUsed}/{state.monthlyArticlesLimit} this mo
          </p>
        </div>
      </div>

      {/* Business Profile (FR-002) */}
      <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-4">
          <div>
            <h2 className="text-base font-semibold">Verified Business Profile (FR-002)</h2>
            <p className="text-xs text-[#52525B]">
              Unverified assumptions are never published as facts. Click any field to verify or
              correct.
            </p>
          </div>
          <StatusPill label={state.websiteDomain} tone="blue" />
        </div>

        <div className="mt-4 divide-y divide-[#E4E4E7]">
          {state.businessProfile.map((field) => (
            <div
              key={field.key}
              className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[#71717A]">{field.label}</span>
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
                      className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-sm"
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
                      className="rounded-lg bg-[#09090B] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      Save & Verify
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-sm text-[#09090B]">{field.value}</p>
                )}
              </div>
              {editingKey !== field.key && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingKey(field.key);
                    setEditValue(field.value);
                  }}
                  className="self-start rounded-lg border border-[#E4E4E7] px-2.5 py-1 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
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

export function AgentModule({ state }: { state: WorkspaceState }) {
  const [messages, setMessages] = useState<
    Array<{ role: "user" | "assistant"; text: string; provider?: string }>
  >([
    {
      role: "assistant",
      text: `Connected to ${state.websiteDomain} in ${state.agentMode} mode. Ask me about audit priorities, keyword opportunities, QA blockers, or Search Console triggers.`,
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
        headers: { "Content-Type": "application/json" },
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
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-xl border border-[#E4E4E7] bg-white flex flex-col h-[560px]">
      <div className="flex items-center justify-between border-b border-[#E4E4E7] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#1D4ED8]" />
          <h2 className="text-sm font-semibold">Conversational SEO Agent (FR-016)</h2>
        </div>
        <StatusPill label={`Mode: ${state.agentMode}`} tone="blue" />
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`max-w-2xl rounded-xl p-4 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto bg-[#09090B] text-white"
                : "border border-[#E4E4E7] bg-[#FAFAFA] text-[#09090B]"
            }`}
          >
            {m.text}
            {m.provider && m.role === "assistant" && (
              <p className="mt-2 font-mono text-[10px] text-[#71717A]">
                source: {m.provider}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-[#E4E4E7] p-4 space-y-2.5">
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
              className="rounded-full border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1 text-xs text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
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
            placeholder="Ask the SEO Agent using your live workspace data..."
            className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm focus:outline-none focus:border-[#1D4ED8]"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-60 cursor-pointer"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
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
      <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
        <h2 className="text-sm font-semibold">Run Live SSRF-Safe Audit (FR-003 / FR-004)</h2>
        <p className="mt-1 text-xs text-[#52525B]">
          Validates DNS & IP ranges before fetching HTML, extracts metadata/headings/schema, and
          recomputes your weighted health score.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onRunAudit(targetUrl);
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <input
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            className="flex-1 rounded-lg border border-[#E4E4E7] px-3 py-2 font-mono text-sm"
            placeholder="https://yourdomain.com"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#09090B] px-4 py-2 text-sm font-medium text-white hover:bg-[#18181B] disabled:opacity-60 cursor-pointer"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Crawl & Audit
          </button>
        </form>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-3">
            <h3 className="text-sm font-semibold">Deterministic Checks</h3>
            <span className="font-mono text-xs text-[#52525B]">
              Score: {state.latestAudit.healthScore}/100 ({state.latestAudit.unknownChecksCount}{" "}
              unknown)
            </span>
          </div>
          <div className="mt-3 divide-y divide-[#E4E4E7]">
            {state.latestAudit.checks.map((chk) => (
              <div key={chk.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                <div>
                  <p className="font-medium text-[#09090B]">{chk.label}</p>
                  <p className="text-[#71717A]">{chk.evidence}</p>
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

        <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <h3 className="border-b border-[#E4E4E7] pb-3 text-sm font-semibold">
            Prioritized SEO Issues ({state.latestAudit.issues.length})
          </h3>
          <div className="mt-3 space-y-3">
            {state.latestAudit.issues.map((iss) => (
              <div
                key={iss.id}
                className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#09090B]">{iss.title}</span>
                  <StatusPill
                    label={iss.severity}
                    tone={iss.severity === "critical" || iss.severity === "high" ? "danger" : "warn"}
                  />
                </div>
                <p className="mt-1 font-mono text-[11px] text-[#71717A] truncate">{iss.url}</p>
                <p className="mt-2 text-[#52525B]">{iss.fix}</p>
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
  const [vol, setVol] = useState("1200");
  const [diff, setDiff] = useState("28");
  const [cluster, setCluster] = useState("Product Workflows");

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
        className="grid gap-3 rounded-xl border border-[#E4E4E7] bg-white p-5 sm:grid-cols-5"
      >
        <input
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="Add seed keyword..."
          className="rounded-lg border border-[#E4E4E7] px-3 py-2 text-sm sm:col-span-2"
        />
        <input
          type="number"
          value={vol}
          onChange={(e) => setVol(e.target.value)}
          placeholder="Monthly searches"
          className="rounded-lg border border-[#E4E4E7] px-3 py-2 font-mono text-sm"
        />
        <input
          type="number"
          value={diff}
          onChange={(e) => setDiff(e.target.value)}
          placeholder="Organic KD (0-100)"
          className="rounded-lg border border-[#E4E4E7] px-3 py-2 font-mono text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Score & Add
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#E4E4E7] bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]">
            <tr>
              <th className="px-4 py-3 font-medium">Keyword & Cluster</th>
              <th className="px-4 py-3 font-medium">Tail / Intent</th>
              <th className="px-4 py-3 font-medium">Monthly Searches</th>
              <th className="px-4 py-3 font-medium">Org. Difficulty</th>
              <th className="px-4 py-3 font-medium">Opportunity</th>
              <th className="px-4 py-3 font-medium">Confidence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E7]">
            {state.keywords.map((k) => (
              <tr key={k.id} className="hover:bg-[#FAFAFA]">
                <td className="px-4 py-3">
                  <p className="font-medium text-[#09090B]">{k.keyword}</p>
                  <p className="text-[11px] text-[#71717A]">{k.cluster}</p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <StatusPill label={k.tailType} />
                    <StatusPill label={k.intent} tone="blue" />
                  </div>
                </td>
                <td className="px-4 py-3 font-mono tabular-nums">
                  {k.avgMonthlySearches !== null ? k.avgMonthlySearches.toLocaleString() : "unknown"}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums">
                  {k.organicDifficultyEstimate !== null ? `${k.organicDifficultyEstimate}/100` : "unknown"}
                </td>
                <td className="px-4 py-3 font-mono font-semibold tabular-nums text-[#09090B]">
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
        <div key={c.id} className="rounded-xl border border-[#E4E4E7] bg-white p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-sm font-semibold text-[#09090B]">{c.domain}</p>
              <p className="text-xs text-[#71717A]">
                {c.type === "business" ? "Business Competitor" : "SERP Competitor"}
              </p>
            </div>
            <StatusPill label={`${c.overlapPercent}% overlap`} tone="blue" />
          </div>
          <p className="mt-4 text-xs font-medium text-[#52525B]">
            Missing Topic Gaps ({c.topicGapCount} total)
          </p>
          <ul className="mt-2 space-y-1.5 text-xs text-[#09090B]">
            {c.topMissingTopics.map((t) => (
              <li key={t} className="rounded-md bg-[#FAFAFA] px-3 py-1.5 border border-[#E4E4E7]">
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

export function ContentModule({ state, busy, onPatch, onRerunQa }: ModuleProps) {
  const [selectedId, setSelectedId] = useState(state.articles[0]?.id ?? "");
  const article = state.articles.find((a) => a.id === selectedId) ?? state.articles[0];
  const [draftBody, setDraftBody] = useState(article?.bodyMarkdown ?? "");

  React.useEffect(() => {
    if (article) setDraftBody(article.bodyMarkdown);
  }, [article?.id]);

  if (!article) {
    return <p className="text-sm text-[#52525B]">No articles in pipeline.</p>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3">
        {state.articles.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setSelectedId(a.id)}
            className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
              a.id === article.id
                ? "border-[#1D4ED8] bg-white ring-1 ring-[#1D4ED8]/20"
                : "border-[#E4E4E7] bg-white hover:bg-[#FAFAFA]"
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
              <span className="font-mono text-xs font-semibold tabular-nums">
                QA {a.qa.weightedScore}/100
              </span>
            </div>
            <p className="mt-2 text-sm font-medium text-[#09090B] line-clamp-2">{a.title}</p>
            <p className="mt-1 font-mono text-[11px] text-[#71717A]">{a.primaryKeyword}</p>
          </button>
        ))}
      </div>

      <div className="space-y-5 lg:col-span-2">
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E4E7] pb-4">
            <div>
              <h3 className="text-base font-semibold text-[#09090B]">{article.title}</h3>
              <p className="mt-1 font-mono text-xs text-[#71717A]">
                /{article.slug} • {article.wordCount} words • {article.sources.length} verified
                sources
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onRerunQa(article.id, draftBody)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium hover:bg-[#F4F4F5] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Save & Re-run QA
              </button>
              <button
                type="button"
                disabled={busy || !article.qa.passed}
                onClick={() =>
                  onPatch({
                    action: "transition_article",
                    articleId: article.id,
                    state: "published" satisfies ArticleState,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#047857] disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve & Publish
              </button>
            </div>
          </div>

          {/* Live Google SERP Preview */}
          <div className="mt-4 rounded-lg border border-[#E4E4E7] bg-white p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
              SERP Snippet Preview
            </p>
            <p className="mt-1.5 text-xs text-[#059669] font-mono">
              {state.websiteDomain}/blog/{article.slug}
            </p>
            <p className="mt-0.5 text-base font-medium text-[#1D4ED8] hover:underline">
              {article.seoTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
              {article.metaDescription}
            </p>
          </div>

          {/* QA Gate Breakdown (FR-010) */}
          <div className="mt-4 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#09090B]">
                Independent QA Gate (85/100 Required)
              </span>
              <StatusPill
                label={article.qa.passed ? `PASSED (${article.qa.weightedScore}/100)` : `BLOCKED (${article.qa.weightedScore}/100)`}
                tone={article.qa.passed ? "success" : "danger"}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              <div>Factual Evidence (25%): {article.qa.factualEvidence}</div>
              <div>Intent (20%): {article.qa.intent}</div>
              <div>Originality (20%): {article.qa.originality}</div>
              <div>Relevance (15%): {article.qa.relevance}</div>
              <div>Readability (10%): {article.qa.readability}</div>
              <div>On-Page SEO (10%): {article.qa.onPageSeo}</div>
            </div>
            {article.qa.hardFailures.length > 0 && (
              <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                <p className="font-semibold">Hard Failures:</p>
                {article.qa.hardFailures.map((hf) => (
                  <p key={hf}>• {hf}</p>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold text-[#52525B]">Editable Markdown Draft</p>
            <textarea
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              rows={12}
              className="mt-2 w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs leading-relaxed font-mono text-[#27272A] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CalendarModule({ state }: { state: WorkspaceState }) {
  return (
    <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
      <h2 className="text-base font-semibold">30-Day Editorial Calendar (FR-011)</h2>
      <div className="mt-4 divide-y divide-[#E4E4E7]">
        {state.articles.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-sm">
            <div>
              <p className="font-medium text-[#09090B]">{a.title}</p>
              <p className="font-mono text-xs text-[#71717A]">
                Target date: {a.scheduledDate ?? "Unscheduled"} • Keyword: {a.primaryKeyword}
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

export function TasksModule({ state, busy, onPatch }: ModuleProps) {
  return (
    <div className="space-y-4">
      {state.tasks.map((task) => (
        <div
          key={task.id}
          className="flex flex-col justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-white p-5 sm:flex-row sm:items-center"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill label={task.lifecycle} tone={task.lifecycle === "executed_verified" ? "success" : task.lifecycle === "awaiting_approval" ? "blue" : "neutral"} />
              <StatusPill label={task.category} />
              <span className="font-mono text-[11px] text-[#71717A]">effort: {task.effort}</span>
            </div>
            <p className="text-sm font-semibold text-[#09090B]">{task.title}</p>
            <p className="text-xs text-[#52525B]">Evidence: {task.evidence}</p>
            <p className="text-xs text-[#059669]">Expected: {task.expectedBenefit}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            {task.lifecycle === "awaiting_approval" && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onPatch({
                      action: "transition_task",
                      taskId: task.id,
                      lifecycle: "executed_verified" satisfies TaskLifecycleState,
                    })
                  }
                  className="rounded-lg bg-[#09090B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#18181B] cursor-pointer"
                >
                  Approve & Execute
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onPatch({
                      action: "transition_task",
                      taskId: task.id,
                      lifecycle: "rejected" satisfies TaskLifecycleState,
                    })
                  }
                  className="rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
                >
                  Reject
                </button>
              </>
            )}
            {task.lifecycle === "executed_verified" && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onPatch({
                    action: "transition_task",
                    taskId: task.id,
                    lifecycle: "rollback" satisfies TaskLifecycleState,
                  })
                }
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 cursor-pointer"
              >
                Rollback
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsModule({ state }: { state: WorkspaceState }) {
  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-xl border border-[#E4E4E7] bg-white">
        <div className="border-b border-[#E4E4E7] px-5 py-4">
          <h2 className="text-sm font-semibold">Search Console Performance (FR-013 / FR-014)</h2>
          <p className="text-xs text-[#71717A]">
            Note: Average position reflects aggregated Search Console data, not exact live ranking.
          </p>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[#52525B]">
            <tr>
              <th className="px-4 py-3 font-medium">Query</th>
              <th className="px-4 py-3 font-medium">Page</th>
              <th className="px-4 py-3 font-medium">Clicks</th>
              <th className="px-4 py-3 font-medium">Impressions</th>
              <th className="px-4 py-3 font-medium">CTR</th>
              <th className="px-4 py-3 font-medium">Avg Pos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E7]">
            {state.gscMetrics.map((row, i) => (
              <tr key={i} className="hover:bg-[#FAFAFA]">
                <td className="px-4 py-3 font-medium">
                  {row.query}{" "}
                  {row.branded && <StatusPill label="branded" />}
                </td>
                <td className="px-4 py-3 font-mono text-[#52525B]">{row.page}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.clicks}</td>
                <td className="px-4 py-3 font-mono tabular-nums">
                  {row.impressions.toLocaleString()}
                </td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.ctr}%</td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.position}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-[#E4E4E7] bg-white p-5">
        <h3 className="text-sm font-semibold">Evidence-Backed Optimization Triggers (FR-015)</h3>
        <div className="mt-3 space-y-3">
          {state.recommendations.map((rec) => (
            <div key={rec.id} className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-xs">
              <div className="flex items-center justify-between">
                <StatusPill label={rec.triggerType} tone="warn" />
                <span className="font-mono text-[#71717A]">cooldown until {rec.cooldownUntil}</span>
              </div>
              <p className="mt-2 font-semibold text-[#09090B]">{rec.recommendedAction}</p>
              <p className="mt-1 text-[#52525B]">Evidence: {rec.evidence}</p>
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
        <div key={intg.id} className="rounded-xl border border-[#E4E4E7] bg-white p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#09090B]">{intg.name}</p>
              <p className="mt-0.5 text-xs text-[#52525B]">{intg.accessLevel}</p>
            </div>
            <StatusPill
              label={intg.connected ? "Connected" : "Disconnected"}
              tone={intg.connected ? "success" : "neutral"}
            />
          </div>
          {intg.quotaDailyLimit && (
            <div className="mt-3 rounded-lg bg-[#FAFAFA] p-2.5 text-xs font-mono text-[#52525B]">
              Daily Quota: {intg.quotaUsedToday} / {intg.quotaDailyLimit} ops
            </div>
          )}
          <div className="mt-4 flex items-center justify-between">
            <span className="text-[11px] text-[#71717A]">
              {intg.lastSyncedAt ? `Last sync: ${intg.lastSyncedAt.slice(0, 10)}` : "Not synced yet"}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => onPatch({ action: "toggle_integration", integrationId: intg.id })}
              className="rounded-lg border border-[#E4E4E7] px-3 py-1.5 text-xs font-medium hover:bg-[#F4F4F5] cursor-pointer"
            >
              {intg.connected ? "Disconnect" : "Connect"}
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
      <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
        <h2 className="text-base font-semibold">Agent Supervision Mode (FR-017)</h2>
        <p className="mt-1 text-xs text-[#52525B]">
          High-risk changes (redirects, canonicals, robots, deletions) always require explicit
          approval regardless of mode.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["advisory", "supervised", "autonomous"] as AgentMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              disabled={busy}
              onClick={() => onPatch({ action: "set_agent_mode", agentMode: mode })}
              className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                state.agentMode === mode
                  ? "border-[#1D4ED8] bg-blue-50/40 ring-1 ring-[#1D4ED8]/20"
                  : "border-[#E4E4E7] bg-[#FAFAFA] hover:bg-white"
              }`}
            >
              <p className="text-sm font-semibold capitalize">{mode}</p>
              <p className="mt-1 text-xs text-[#52525B]">
                {mode === "advisory"
                  ? "Read & recommend only; zero writes."
                  : mode === "supervised"
                  ? "Default: human approval before publishing."
                  : "Pre-authorized low-risk updates only."}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Subscription & Atomic Quota (FR-019)</h3>
            <p className="text-xs text-[#52525B]">
              Current Plan: <span className="font-semibold uppercase">{state.plan}</span> (
              {state.monthlyArticlesUsed}/{state.monthlyArticlesLimit} articles used this cycle)
            </p>
          </div>
          <a
            href="/#pricing"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
          >
            Compare Plans
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-[#71717A]">
          <ShieldAlert className="h-4 w-4 text-[#059669]" />
          Permissions and quotas are enforced by backend API routes before expensive AI or crawl
          jobs execute.
        </div>
      </div>
    </div>
  );
}
