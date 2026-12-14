"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuditReport } from "@/lib/types";

export function LandingAuditHero() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReport | null>(null);

  const started = useRef(false);

  // The home page's address form links here as /website-health?url=...
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const target = new URLSearchParams(window.location.search).get("url");
    if (target) {
      setUrl(target);
      void runAudit(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleRunAudit(e: React.FormEvent) {
    e.preventDefault();
    void runAudit(url);
  }

  async function runAudit(address: string) {
    setReport(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: /^https?:\/\//i.test(address.trim())
            ? address.trim()
            : "https://" + address.trim(),
          saveToWorkspace: false,
        }),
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
    <div className="mx-auto w-full max-w-2xl">
      <form
        onSubmit={handleRunAudit}
        className="flex flex-col gap-2 rounded-2xl border border-indigo-200/80 bg-white p-2 shadow-[0_12px_40px_-10px_rgba(79,70,229,0.16)] sm:flex-row sm:items-center focus-within:border-violet-500 transition"
      >
        <input
          type="text"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="yourwebsite.com"
          aria-label="Website URL for free audit"
          className="flex-1 bg-transparent px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none "
        />
        <Button
          type="submit"
          disabled={loading}
          size="lg"
          className="rounded-xl"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking...
            </>
          ) : (
            <>Check my website</>
          )}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Checks publicly accessible pages
        </span>
        <span>No credit card required</span>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 text-left"
        >
          {error}
        </div>
      )}

      {report && (
        <div
          aria-live="polite"
          className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#ac361f]">
                Your website audit
              </p>
              <p className="mt-0.5 text-xs text-slate-700 break-all">
                {report.url}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="text-right">
                <span className="block text-[11px] text-slate-500">
                  Health Score
                </span>
                <span className="text-xl font-bold tabular-nums text-slate-900">
                  {report.healthScore}/100
                </span>
              </div>
              <Link
                href="/app"
                className="rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Try for 7 days
              </Link>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl bg-stone-50 p-3">
              <span className="text-slate-500">Words</span>
              <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                {report.pageSummary.wordCount}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <span className="text-slate-500">Main / subheadings</span>
              <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                {report.pageSummary.h1Count} / {report.pageSummary.h2Count}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <span className="text-slate-500">Missing image descriptions</span>
              <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                {report.pageSummary.imagesMissingAlt}/
                {report.pageSummary.imagesTotal}
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <span className="text-slate-500">Response time</span>
              <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                {report.pageSummary.loadTimeMs}ms
              </p>
            </div>
          </div>

          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-medium">
              Review the evidence · {report.knownChecksCount} scored,{" "}
              {report.unknownChecksCount} unavailable
            </summary>
            <p className="mt-2">
              Unavailable checks carry no weight in the score.
            </p>
            <ul className="mt-3 space-y-2">
              {report.checks.map((check) => (
                <li key={check.id} className="break-words">
                  <strong>
                    {check.label} ·{" "}
                    {check.status === "unknown"
                      ? "Unavailable"
                      : check.status === "pass"
                        ? "Passed"
                        : "Needs review"}
                  </strong>
                  <p>{check.evidence}</p>
                </li>
              ))}
            </ul>
          </details>
          <div className="mt-4 space-y-2">
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                No recommendations from the {report.knownChecksCount} checks we
                could run.
              </div>
            ) : (
              report.issues.map((issue) => (
                <div
                  key={issue.id}
                  className="flex items-start gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50/50 p-3 text-xs"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      {issue.title}
                    </p>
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
