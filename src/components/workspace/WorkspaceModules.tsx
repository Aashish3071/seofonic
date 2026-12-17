"use client";

import { useState } from "react";
import {
  ExternalLink,
  Loader2,
  Play,
  Plus,
  Send,
  ShieldAlert,
} from "lucide-react";
import type { AuditReport, KeywordRecord, WorkspaceState } from "@/lib/types";
import type { SourceState } from "@/lib/engine/model";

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
                    label={field.value.trim() ? field.status : "not found"}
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
                  <p className="mt-1 text-sm text-[var(--ink)]">
                    {field.value.trim() || (
                      <span className="text-[var(--ink-faint)]">
                        Not found on your website. Add it if you’d like drafts to use it.
                      </span>
                    )}
                  </p>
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
                  {field.value.trim() ? "Edit" : "Add"}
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
      text: `Ask about the website for ${state.organizationName}. I answer from your latest website check, the Action list and the sources you’ve connected.`,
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
            "What should I fix first?",
            ...(state.analysis?.actions.length ? ["Explain the top action in plain words"] : []),
            ...(state.analysis?.search ? ["Which searches bring me the most clicks?"] : []),
            ...(state.keywords.length ? ["Which of my keywords has no page yet?"] : []),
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

/** A page from another website that was checked but not saved. */
export interface OtherSiteCheck {
  report: AuditReport;
  host: string;
}

export function AuditModule({
  state,
  busy,
  onRunAudit,
  hostname = "",
  otherSite = null,
  onClearOtherSite,
}: ModuleProps & {
  hostname?: string;
  otherSite?: OtherSiteCheck | null;
  onClearOtherSite?: () => void;
}) {
  const [targetUrl, setTargetUrl] = useState(state.websiteDomain);
  const own = hostname || state.websiteDomain.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
  const report = otherSite?.report ?? state.latestAudit;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
        <h2 className="text-sm font-semibold">Check a web page</h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Check a page on {own || "your website"}. Each problem found becomes a
          task, with an owner and a date to fix it by. You can check a page from
          any other website too: it’s shown here but not saved.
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

      {otherSite && (
        <div
          role="status"
          className="rounded-xl border border-[var(--line)] bg-[var(--surface-sunk)] p-5 text-xs text-[var(--ink-muted)]"
        >
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            This check of {otherSite.host} isn’t saved
          </h2>
          <p className="mt-1">
            This workspace is for {own || "another website"}, so its fixes don’t
            go on your Action list. To track {otherSite.host}, add it as a
            website from{" "}
            <a className="underline" href="/app/account">
              Account and team
            </a>
            .
          </p>
          {onClearOtherSite && (
            <button
              type="button"
              onClick={onClearOtherSite}
              className="mt-2 cursor-pointer font-medium text-[var(--brand)] underline"
            >
              Show {own || "your website"}’s check again
            </button>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
            <h3 className="text-sm font-semibold">
              Page checks{otherSite ? ` for ${otherSite.host}` : ""}
            </h3>
            <span className="tabular-nums text-xs text-[var(--ink-muted)]">
              Score: {report.healthScore}/100 (
              {report.unknownChecksCount} unknown)
            </span>
          </div>
          <div className="mt-3 divide-y divide-[var(--line)]">
            {report.checks.map((chk) => (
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
            Suggested fixes ({report.issues.length})
          </h3>
          {!otherSite && report.issues.length > 0 && (
            <p className="mt-3 text-xs text-[var(--ink-muted)]">
              Each fix is also in Tasks, with an owner and a date. Checking the
              page again closes the ones you’ve fixed.
            </p>
          )}
          <div className="mt-3 space-y-3">
            {report.issues.map((iss) => (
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

/** Where a keyword's monthly searches came from, in plain words. */
function volumeSource(k: KeywordRecord) {
  if (k.avgMonthlySearches === null) return null;
  if (k.source === "google_ads_keyword_planner" || k.source === "google_ads_explorer")
    return `Google Keyword Planner estimate${
      k.bidLow != null && k.bidHigh != null
        ? ` · top-of-page bid ${k.bidLow.toFixed(2)}–${k.bidHigh.toFixed(2)} (Google Ads account currency)`
        : ""
    }`;
  if (k.source === "gsc") return "Google Search Console";
  return "You entered it";
}

export function KeywordsModule({
  state,
  busy,
  onAddKeyword,
  googleAds,
}: ModuleProps & { googleAds?: SourceState }) {
  const [kw, setKw] = useState("");
  const [vol, setVol] = useState("");
  const [diff, setDiff] = useState("");
  const cluster = "Added manually";
  const googleOn = googleAds?.status === "connected";

  return (
    <div className="space-y-6">
      {!googleOn && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-sunk)] p-5 text-xs text-[var(--ink-muted)]">
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Search volumes are waiting on Google Ads
          </h2>
          <p className="mt-1">
            Monthly searches, competition and bids come from Google Keyword Planner, which isn’t switched on for
            Seofonic yet. Until it is, a phrase shows no search figures and no opportunity score, unless you type in a
            monthly search figure you trust.
          </p>
          {googleAds?.status === "not_connected" && googleAds.howToConnect && (
            <p className="mt-1">To switch it on: {googleAds.howToConnect}</p>
          )}
        </div>
      )}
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
          setVol("");
          setDiff("");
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
          placeholder={googleOn ? "Monthly searches (blank: Google fills it)" : "Monthly searches, if you know them"}
          className="rounded-lg border border-[var(--line)] px-3 py-2 tabular-nums text-sm"
        />
        <input
          type="number"
          min={0}
          max={100}
          aria-label="Your difficulty estimate from 0 to 100"
          value={diff}
          onChange={(e) => setDiff(e.target.value)}
          placeholder="Your difficulty (0–100)"
          className="rounded-lg border border-[var(--line)] px-3 py-2 tabular-nums text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-[var(--on-accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add keyword
        </button>
      </form>

      {state.keywords.length === 0 ? (
        <div className="wsEmpty">
          <h2>No keywords yet</h2>
          <p>
            Add the phrases your customers search for. Seofonic checks whether a page on your site already covers each
            one, and phrases without a page go into the 30-day content plan.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--line)] bg-[var(--surface-sunk)] text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Keyword</th>
                <th className="px-4 py-3 font-medium">Length / Intent</th>
                <th className="px-4 py-3 font-medium">Monthly searches</th>
                <th className="px-4 py-3 font-medium">Your difficulty</th>
                <th className="px-4 py-3 font-medium">Opportunity</th>
                <th className="px-4 py-3 font-medium">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {state.keywords.map((k) => {
                const from = volumeSource(k);
                return (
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
                    <td className="px-4 py-3 tabular-nums">
                      {k.avgMonthlySearches !== null ? k.avgMonthlySearches.toLocaleString() : "—"}
                      <p className="text-[11px] font-normal text-[var(--ink-faint)]">
                        {from ?? (googleOn ? "Google had no figure for your country" : "Needs Google Ads")}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {k.organicDifficultyEstimate !== null ? `${k.organicDifficultyEstimate}/100` : "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-[var(--ink)]">
                      {k.opportunityScore !== null ? (
                        `${k.opportunityScore}/100`
                      ) : (
                        <span className="font-normal text-[var(--ink-faint)]">No score without monthly searches</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {k.opportunityScore !== null ? (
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
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function SettingsModule({ state, expires }: { state: WorkspaceState; expires: number }) {
  const ends = new Date(expires).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Workspace trial</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {state.websiteDomain} · free trial until {ends}
            </p>
          </div>
          <a
            href="/pricing"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--brand)] hover:underline"
          >
            Compare plans
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-[var(--ink-faint)]">
          <ShieldAlert className="h-4 w-4 text-[var(--good)]" />
          Your trial ends automatically. No payment is taken.
        </div>
      </div>
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <h2 className="text-sm font-semibold">Team, sign-in and your data</h2>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Invite people, change their roles, export or delete your account on the account page. Articles always need a
          person’s approval before they’re published.
        </p>
        <a
          href="/app/account"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--brand)] hover:underline"
        >
          Account and team
        </a>
      </div>
    </div>
  );
}
