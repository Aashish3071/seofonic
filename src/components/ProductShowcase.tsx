"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  LineChart,
  Lock,
  Search,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

type ShowcaseTab = "audit" | "keywords" | "qa" | "gsc";

export function ProductShowcase() {
  const [tab, setTab] = useState<ShowcaseTab>("audit");

  const tabs: Array<{ id: ShowcaseTab; label: string; badge: string }> = [
    { id: "audit", label: "Technical Audit", badge: "FR-004" },
    { id: "keywords", label: "Keyword Scoring", badge: "FR-005" },
    { id: "qa", label: "85/100 QA Gate", badge: "FR-010" },
    { id: "gsc", label: "GSC Optimization", badge: "FR-015" },
  ];

  return (
    <div className="rounded-2xl border border-[#E4E4E7] bg-white shadow-[0_20px_50px_-12px_rgba(9,9,11,0.08)] overflow-hidden">
      {/* Window Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E4E4E7]" />
          </div>
          <span className="ml-2 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#52525B]">
            app.stratarank.ai/acmecloudops
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Supervised Mode
          </span>
        </div>
      </div>

      {/* Interactive Tab Switcher */}
      <div className="flex overflow-x-auto border-b border-[#E4E4E7] bg-white px-4 pt-2 gap-1">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? "border-[#1D4ED8] text-[#09090B]"
                  : "border-transparent text-[#71717A] hover:text-[#09090B]"
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  active ? "bg-[#1D4ED8]/10 text-[#1D4ED8]" : "bg-[#F4F4F5] text-[#71717A]"
                }`}
              >
                {t.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-6 bg-white">
        {tab === "audit" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-4 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 flex flex-col justify-between">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                  Weighted Health Score
                </p>
                <div className="mt-4 flex items-center gap-4">
                  <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="#E4E4E7"
                      strokeWidth="7"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="32"
                      fill="none"
                      stroke="#1D4ED8"
                      strokeWidth="7"
                      strokeDasharray={`${2 * Math.PI * 32 * 0.81} ${2 * Math.PI * 32}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div>
                    <p className="text-3xl font-semibold tabular-nums">81/100</p>
                    <p className="text-xs text-[#52525B]">42 pages crawled</p>
                    <p className="text-[11px] text-amber-700 mt-0.5">
                      1 unknown check excluded
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-5 border-t border-[#E4E4E7] pt-3 text-xs text-[#52525B] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#059669] shrink-0" />
                SSRF & DNS verified before every hop
              </div>
            </div>

            <div className="lg:col-span-8 space-y-2.5">
              {[
                {
                  title: "Missing meta description on 6 /integrations/* pages",
                  sev: "HIGH",
                  evidence: "Empty <meta name=\"description\">; GSC CTR 1.1%",
                  fix: "Generate 140-char FinOps outcome descriptions",
                  tone: "text-rose-700 bg-rose-50 border-rose-200",
                },
                {
                  title: "9 Kubernetes diagram images missing alt attributes",
                  sev: "MEDIUM",
                  evidence: "/blog/k8s-rightsizing • 9 of 14 <img> empty alt",
                  fix: "Add descriptive alt text for image search & WCAG 2.2 AA",
                  tone: "text-amber-800 bg-amber-50 border-amber-200",
                },
                {
                  title: "Core Web Vitals (Field CrUX)",
                  sev: "UNKNOWN",
                  evidence: "CrUX API not connected — never marked as passed",
                  fix: "Connect PageSpeed Insights key in Integrations",
                  tone: "text-[#52525B] bg-[#F4F4F5] border-[#E4E4E7]",
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${row.tone}`}
                      >
                        {row.sev}
                      </span>
                      <p className="text-sm font-medium text-[#09090B]">{row.title}</p>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#71717A]">{row.evidence}</p>
                    <p className="mt-1 text-xs text-[#52525B]">Fix: {row.fix}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "keywords" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B]">
              <span>
                Source: Google Ads <code className="rounded bg-[#F4F4F5] px-1">KeywordPlanIdeaService</code>{" "}
                (Explorer Access) + Search Console
              </span>
              <span className="font-mono text-[11px] text-[#059669]">
                Opportunity = 20% Demand + 30% Relevance + 20% Intent + 20% Feasibility + 10% Gap
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#E4E4E7]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] border-b border-[#E4E4E7] text-[#52525B]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Keyword</th>
                    <th className="px-4 py-2.5 font-medium">Classification</th>
                    <th className="px-4 py-2.5 font-medium">Volume</th>
                    <th className="px-4 py-2.5 font-medium">Org. KD</th>
                    <th className="px-4 py-2.5 font-medium">Opportunity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {[
                    {
                      kw: "b2b saas seo automation",
                      cls: "long-tail • informational",
                      vol: "1,900/mo",
                      kd: "34/100",
                      score: 82,
                    },
                    {
                      kw: "kubernetes cost optimization software",
                      cls: "long-tail • commercial",
                      vol: "2,400/mo",
                      kd: "48/100",
                      score: 79,
                    },
                    {
                      kw: "how to reduce aws nat gateway costs",
                      cls: "long-tail • informational",
                      vol: "1,300/mo",
                      kd: "22/100",
                      score: 84,
                    },
                  ].map((r) => (
                    <tr key={r.kw}>
                      <td className="px-4 py-3 font-medium text-[#09090B]">{r.kw}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#52525B]">{r.cls}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{r.vol}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{r.kd}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 rounded-full bg-[#E4E4E7] overflow-hidden">
                            <div
                              className="h-full bg-[#1D4ED8]"
                              style={{ width: `${r.score}%` }}
                            />
                          </div>
                          <span className="font-mono font-semibold tabular-nums">{r.score}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "qa" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Independent QA Gate</span>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  PASSED • 91/100
                </span>
              </div>
              <p className="mt-2 text-xs text-[#52525B]">
                Minimum threshold: <strong className="text-[#09090B]">85/100</strong>. Hard-fail
                rules block fabricated sources, copied text, and unverified claims.
              </p>
              <div className="mt-4 space-y-2.5 text-xs">
                {[
                  { label: "Factual Evidence (25%)", val: 94 },
                  { label: "Search Intent (20%)", val: 90 },
                  { label: "Originality (20%)", val: 91 },
                  { label: "Business Relevance (15%)", val: 92 },
                  { label: "Readability (10%)", val: 89 },
                  { label: "On-Page SEO (10%)", val: 90 },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-[#52525B]">{m.label}</span>
                      <span className="font-mono font-semibold tabular-nums">{m.val}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#E4E4E7] overflow-hidden">
                      <div className="h-full bg-[#059669]" style={{ width: `${m.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[#E4E4E7] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#09090B]">
                <FileCheck2 className="h-4 w-4 text-[#1D4ED8]" />
                Traceable Citations & WordPress Pre-Flight
              </div>
              <div className="space-y-2 text-xs">
                {[
                  "https://developers.google.com/search/docs/fundamentals/creating-helpful-content",
                  "https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls",
                  "https://wordpress.org/documentation/article/rest-api-handbook/",
                ].map((src) => (
                  <div
                    key={src}
                    className="flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 font-mono text-[11px] text-[#52525B]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                    <span className="truncate">{src}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3 text-xs text-[#52525B] flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#09090B] shrink-0" />
                Idempotency key & pre-write snapshot armed before WordPress REST publish.
              </div>
            </div>
          </div>
        )}

        {tab === "gsc" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-semibold text-[#09090B]">
                    Non-Branded Organic Impressions (28d vs Prior Period)
                  </p>
                  <p className="text-[11px] text-[#71717A]">
                    Equivalent-period comparison • Seasonality & indexing lag labeled
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669]">
                  <TrendingUp className="h-3.5 w-3.5" />
                  +28.4%
                </span>
              </div>
              <svg viewBox="0 0 420 130" className="w-full h-32">
                <polyline
                  fill="none"
                  stroke="#E4E4E7"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  points="10,105 70,98 130,100 190,90 250,92 310,84 370,80 410,76"
                />
                <polyline
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="2.5"
                  points="10,98 70,88 130,78 190,66 250,55 310,42 370,29 410,18"
                />
              </svg>
            </div>
            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-xl border border-[#E4E4E7] p-4 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5" />
                  High Impressions / Low CTR Trigger
                </div>
                <p className="mt-1.5 text-[#52525B]">
                  <code className="font-mono">/integrations/kubernetes</code> has 6,820 impressions
                  at 1.38% CTR. Suggested metadata rewrite queued for approval.
                </p>
              </div>
              <div className="rounded-xl border border-[#E4E4E7] p-4 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
                  <LineChart className="h-3.5 w-3.5" />
                  Striking-Distance (Pos 11–20)
                </div>
                <p className="mt-1.5 text-[#52525B]">
                  <code className="font-mono">/blog/finops-checklist</code> sits at avg position
                  11.8. Content refresh & 3 internal links queued.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function RoiCalculator() {
  const [articlesPerMonth, setArticlesPerMonth] = useState(8);
  const [agencyMonthlyCost, setAgencyMonthlyCost] = useState(1800);

  const recommendedPlan =
    articlesPerMonth <= 4 ? { name: "Starter", cost: 19 } : { name: "Growth", cost: 39 };
  const annualSavings = (agencyMonthlyCost - recommendedPlan.cost) * 12;

  return (
    <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Cost & Workload Model (BRD Section 2 & 9)
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#09090B]">
              Replace fragmented tools and agency retainers
            </h3>
            <p className="mt-2 text-sm text-[#52525B]">
              Adjust your monthly publishing cadence and current agency or freelancer spend to
              estimate annual savings.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-medium mb-2">
                <span>QA-verified SEO articles per month</span>
                <span className="font-mono font-semibold tabular-nums">{articlesPerMonth} articles</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={articlesPerMonth}
                onChange={(e) => setArticlesPerMonth(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-2">
                <span>Current SEO agency / tool stack spend</span>
                <span className="font-mono font-semibold tabular-nums">
                  ${agencyMonthlyCost.toLocaleString()}/mo
                </span>
              </div>
              <input
                type="range"
                min={300}
                max={4000}
                step={100}
                value={agencyMonthlyCost}
                onChange={(e) => setAgencyMonthlyCost(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-4">
            <div>
              <p className="text-xs text-[#71717A]">Recommended Plan</p>
              <p className="text-lg font-semibold text-[#09090B]">
                {recommendedPlan.name} (${recommendedPlan.cost}/mo)
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              &gt;70% less manual work
            </span>
          </div>
          <div>
            <p className="text-xs text-[#71717A]">Estimated Annual Savings</p>
            <p className="mt-1 text-3xl font-semibold tabular-nums text-[#09090B]">
              ${annualSavings.toLocaleString()}
              <span className="text-sm font-normal text-[#71717A]"> /year</span>
            </p>
          </div>
          <p className="text-[11px] leading-relaxed text-[#71717A]">
            Includes technical crawl, verified keyword clustering, 85/100 QA gate, WordPress
            publishing, and Search Console reporting.
          </p>
        </div>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: "How does StrataRank avoid generic AI slop and hallucinated SEO metrics?",
    a: "Keyword volume comes from Google Ads KeywordPlanIdeaService, rankings/clicks come from Google Search Console, and every article must pass an independent 85/100 QA gate with traceable sources. Unverified claims and missing checks are flagged rather than fabricated.",
  },
  {
    q: "Does StrataRank substitute Google Ads advertiser competition for organic difficulty?",
    a: "Never. Advertiser competition reflects paid bidding density, not organic SERP strength. StrataRank keeps them strictly separate and flags reduced confidence whenever organic difficulty signals are unavailable.",
  },
  {
    q: "Can the AI make unrestricted changes to my live WordPress site?",
    a: "No. Supervised mode is the default. WordPress writes use idempotency keys, pre-write version snapshots, read-back verification, and conflict detection. High-risk changes like redirects, canonicals, or deletions always require explicit approval.",
  },
  {
    q: "Do you guarantee #1 Google rankings or specific traffic increases?",
    a: "No. In line with search policy and honest B2B reporting, StrataRank guarantees disciplined, evidence-backed execution and transparent measurement—never artificial ranking guarantees.",
  },
];

export function LandingFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E4E4E7] rounded-2xl border border-[#E4E4E7] bg-white">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="p-5 sm:px-6">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="text-sm font-semibold text-[#09090B]">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#71717A] transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="mt-3 text-sm leading-relaxed text-[#52525B]">{item.a}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
