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
        className="flex flex-col gap-2 rounded-lg border border-[#D6D3CD] bg-white p-1.5 shadow-xs sm:flex-row sm:items-center focus-within:border-[#111110] transition"
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://yourdomain.com"
          aria-label="Website URL for free audit"
          className="flex-1 bg-transparent px-3 py-2 text-sm text-[#111110] placeholder:text-[#78716C] focus:outline-none font-mono"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#111110] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#292524] disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Auditing
            </>
          ) : (
            <>
              Run live audit
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <p className="mt-2.5 text-xs text-[#78716C]">
        SSRF-verified live crawl. Unchecked signals (e.g. CrUX) are excluded rather than marked passed.
      </p>

      {error && (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-5 rounded-lg border border-[#E2E0D8] bg-white p-4 text-left">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E0D8] pb-3">
            <div>
              <p className="font-mono text-[11px] text-[#78716C] truncate max-w-xs">
                {report.url}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-sm font-semibold tabular-nums text-[#111110]">
                {report.healthScore}/100
              </span>
              <Link
                href="/app"
                className="text-xs font-medium text-[#14532D] hover:underline"
              >
                Open in workspace →
              </Link>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 text-[11px]">
            <div>
              <span className="text-[#78716C]">Words</span>
              <p className="font-mono font-medium tabular-nums">{report.pageSummary.wordCount}</p>
            </div>
            <div>
              <span className="text-[#78716C]">H1 / H2</span>
              <p className="font-mono font-medium tabular-nums">
                {report.pageSummary.h1Count} / {report.pageSummary.h2Count}
              </p>
            </div>
            <div>
              <span className="text-[#78716C]">Missing alt</span>
              <p className="font-mono font-medium tabular-nums">
                {report.pageSummary.imagesMissingAlt}/{report.pageSummary.imagesTotal}
              </p>
            </div>
            <div>
              <span className="text-[#78716C]">Latency</span>
              <p className="font-mono font-medium tabular-nums">{report.pageSummary.loadTimeMs}ms</p>
            </div>
          </div>

          <div className="mt-3 border-t border-[#E2E0D8] pt-3 space-y-1.5">
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-[#14532D]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All {report.knownChecksCount} deterministic on-page checks passed.
              </div>
            ) : (
              report.issues.slice(0, 3).map((issue) => (
                <div key={issue.id} className="flex items-start gap-2 text-xs text-[#57534E]">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>
                    <strong className="font-medium text-[#111110]">{issue.title}:</strong>{" "}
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
