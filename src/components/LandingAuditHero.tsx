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
    <div className="mx-auto mt-8 w-full max-w-xl">
      <form
        onSubmit={handleRunAudit}
        className="flex flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-sm sm:flex-row sm:items-center focus-within:border-[#5B46F6] transition"
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://yourdomain.com"
          aria-label="Website URL for free audit"
          className="flex-1 bg-transparent px-3.5 py-2.5 text-sm text-[#0D1117] placeholder:text-[#9CA3AF] focus:outline-none font-mono"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#5B46F6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4F46E5] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Auditing...
            </>
          ) : (
            <>
              Audit my site
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-3 text-xs text-[#6B7280]">
        Free live technical check. No credit card required.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 text-left">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-5 rounded-xl border border-[#E5E7EB] bg-white p-5 text-left shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3F4F6] pb-3.5">
            <p className="font-mono text-xs text-[#4B5563] truncate max-w-xs">
              {report.url}
            </p>
            <div className="flex items-center gap-4">
              <span className="font-mono text-base font-bold tabular-nums text-[#0D1117]">
                {report.healthScore}/100
              </span>
              <Link
                href="/app"
                className="text-xs font-semibold text-[#5B46F6] hover:underline"
              >
                Open workspace →
              </Link>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-4 gap-3 text-[11px]">
            <div>
              <span className="text-[#6B7280]">Words</span>
              <p className="font-mono font-semibold tabular-nums text-[#0D1117]">
                {report.pageSummary.wordCount}
              </p>
            </div>
            <div>
              <span className="text-[#6B7280]">H1 / H2</span>
              <p className="font-mono font-semibold tabular-nums text-[#0D1117]">
                {report.pageSummary.h1Count} / {report.pageSummary.h2Count}
              </p>
            </div>
            <div>
              <span className="text-[#6B7280]">Missing alt</span>
              <p className="font-mono font-semibold tabular-nums text-[#0D1117]">
                {report.pageSummary.imagesMissingAlt}/{report.pageSummary.imagesTotal}
              </p>
            </div>
            <div>
              <span className="text-[#6B7280]">Latency</span>
              <p className="font-mono font-semibold tabular-nums text-[#0D1117]">
                {report.pageSummary.loadTimeMs}ms
              </p>
            </div>
          </div>

          <div className="mt-3.5 border-t border-[#F3F4F6] pt-3.5 space-y-1.5">
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All {report.knownChecksCount} on-page checks passed.
              </div>
            ) : (
              report.issues.slice(0, 3).map((issue) => (
                <div key={issue.id} className="flex items-start gap-2 text-xs text-[#4B5563]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                  <span>
                    <strong className="font-medium text-[#0D1117]">{issue.title}:</strong>{" "}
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
