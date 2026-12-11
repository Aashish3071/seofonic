"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import type { AuditReport } from "@/lib/types";

export function LandingAuditHero() {
  const [url, setUrl] = useState("https://example.com");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);

  async function handleRunAudit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, saveToWorkspace: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to audit URL.");
        setReport(null);
      } else {
        setReport(data.report);
      }
    } catch {
      setError("Network error while running live audit.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-8 w-full max-w-xl">
      <form
        onSubmit={handleRunAudit}
        className="flex flex-col gap-2 rounded-xl border border-white/15 bg-white/[0.05] p-1.5 backdrop-blur-md sm:flex-row sm:items-center focus-within:border-emerald-400/60 transition"
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://yourdomain.com"
          aria-label="Website URL for free audit"
          className="flex-1 bg-transparent px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none font-mono"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-[#0A0A0B] transition hover:bg-emerald-400 disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Auditing...
            </>
          ) : (
            <>
              Run Free Audit
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-3 text-xs text-zinc-400">
        SSRF-verified live crawl • Unchecked signals excluded, never marked passed • Results in &lt; 5s
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-5 rounded-xl border border-white/15 bg-[#121215] p-5 text-left shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <p className="font-mono text-xs text-zinc-300 truncate max-w-xs">
              {report.url}
            </p>
            <div className="flex items-center gap-4">
              <span className="font-mono text-base font-semibold tabular-nums text-emerald-400">
                {report.healthScore}/100
              </span>
              <Link
                href="/app"
                className="text-xs font-medium text-white hover:text-emerald-400 transition"
              >
                Open in workspace →
              </Link>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-3 text-[11px]">
            <div>
              <span className="text-zinc-500">Words</span>
              <p className="font-mono font-medium tabular-nums text-zinc-200">
                {report.pageSummary.wordCount}
              </p>
            </div>
            <div>
              <span className="text-zinc-500">H1 / H2</span>
              <p className="font-mono font-medium tabular-nums text-zinc-200">
                {report.pageSummary.h1Count} / {report.pageSummary.h2Count}
              </p>
            </div>
            <div>
              <span className="text-zinc-500">Missing alt</span>
              <p className="font-mono font-medium tabular-nums text-zinc-200">
                {report.pageSummary.imagesMissingAlt}/{report.pageSummary.imagesTotal}
              </p>
            </div>
            <div>
              <span className="text-zinc-500">Latency</span>
              <p className="font-mono font-medium tabular-nums text-zinc-200">
                {report.pageSummary.loadTimeMs}ms
              </p>
            </div>
          </div>

          <div className="mt-3.5 border-t border-white/10 pt-3.5 space-y-2">
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All {report.knownChecksCount} deterministic on-page checks passed.
              </div>
            ) : (
              report.issues.slice(0, 3).map((issue) => (
                <div key={issue.id} className="flex items-start gap-2 text-xs text-zinc-300">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  <span>
                    <strong className="font-medium text-white">{issue.title}:</strong>{" "}
                    {issue.fix}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
