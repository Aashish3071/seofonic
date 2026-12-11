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
    <div className="mt-8 w-full max-w-2xl">
      <form
        onSubmit={handleRunAudit}
        className="flex flex-col gap-2 rounded-xl border border-[#E4E4E7] bg-white p-2 shadow-sm sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter your website URL (e.g. https://yourdomain.com)"
          aria-label="Website URL for free audit"
          className="flex-1 bg-transparent px-3 py-2 text-sm text-[#09090B] placeholder:text-[#71717A] focus:outline-none font-mono"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#09090B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#18181B] disabled:opacity-60 cursor-pointer"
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

      <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#52525B]">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
          SSRF-protected live crawler
        </span>
        <span>•</span>
        <span>Unknown checks excluded, never marked passed</span>
        <span>•</span>
        <span>Results in under 5s</span>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {report && (
        <div className="mt-5 rounded-xl border border-[#E4E4E7] bg-white p-5 shadow-sm text-left">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#71717A]">
                Live Technical Audit
              </p>
              <p className="mt-0.5 font-mono text-sm font-medium text-[#09090B] truncate max-w-md">
                {report.url}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="block text-xs text-[#71717A]">Health Score</span>
                <span className="text-2xl font-semibold tabular-nums text-[#09090B]">
                  {report.healthScore}
                  <span className="text-sm font-normal text-[#71717A]">/100</span>
                </span>
              </div>
              <Link
                href="/app"
                className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5]"
              >
                Open Full Workspace
              </Link>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-2.5">
              <span className="text-[#71717A]">Word Count</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#09090B]">
                {report.pageSummary.wordCount}
              </p>
            </div>
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-2.5">
              <span className="text-[#71717A]">H1 / H2 Tags</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#09090B]">
                {report.pageSummary.h1Count} / {report.pageSummary.h2Count}
              </p>
            </div>
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-2.5">
              <span className="text-[#71717A]">Images Missing Alt</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#09090B]">
                {report.pageSummary.imagesMissingAlt} / {report.pageSummary.imagesTotal}
              </p>
            </div>
            <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-2.5">
              <span className="text-[#71717A]">Load Time</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#09090B]">
                {report.pageSummary.loadTimeMs} ms
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-[#059669]">
                <CheckCircle2 className="h-4 w-4" />
                All {report.knownChecksCount} deterministic on-page checks passed.
              </div>
            ) : (
              report.issues.slice(0, 3).map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-2.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-xs"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-medium text-[#09090B]">{issue.title}</p>
                    <p className="mt-0.5 text-[#52525B]">{issue.fix}</p>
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
