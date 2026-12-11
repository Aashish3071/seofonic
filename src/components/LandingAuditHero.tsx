"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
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
    <div className="mx-auto mt-8 w-full max-w-2xl">
      <form
        onSubmit={handleRunAudit}
        className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_30px_rgb(15,23,42,0.06)] sm:flex-row sm:items-center focus-within:border-indigo-500 transition"
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter your website URL (e.g. https://yourdomain.com)"
          aria-label="Website URL for free audit"
          className="flex-1 bg-transparent px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-mono"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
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

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          SSRF-protected live crawl
        </span>
        <span>No credit card required</span>
        <span>Google Ads Explorer + GSC ready</span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 text-left">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                Live Audit Result
              </p>
              <p className="mt-0.5 font-mono text-xs text-slate-700 truncate max-w-sm">
                {report.url}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="block text-[11px] text-slate-500">Health Score</span>
                <span className="font-mono text-xl font-bold tabular-nums text-slate-900">
                  {report.healthScore}/100
                </span>
              </div>
              <Link
                href="/app"
                className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Open Workspace →
              </Link>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500">Words</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                {report.pageSummary.wordCount}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500">H1 / H2</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                {report.pageSummary.h1Count} / {report.pageSummary.h2Count}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500">Missing Alt</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                {report.pageSummary.imagesMissingAlt}/{report.pageSummary.imagesTotal}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <span className="text-slate-500">Latency</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900">
                {report.pageSummary.loadTimeMs}ms
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                All {report.knownChecksCount} deterministic on-page checks passed.
              </div>
            ) : (
              report.issues.slice(0, 3).map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-2.5 rounded-lg border border-amber-200/70 bg-amber-50/50 p-3 text-xs"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold text-slate-900">{issue.title}</p>
                    <p className="mt-0.5 text-slate-600">{issue.fix}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
