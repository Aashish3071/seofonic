"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

type ShowcaseTab = "audit" | "keywords" | "qa" | "gsc";

export function ProductShowcase() {
  const [tab, setTab] = useState<ShowcaseTab>("audit");

  const tabs: Array<{ id: ShowcaseTab; label: string; code: string }> = [
    { id: "audit", label: "Technical Audit", code: "01" },
    { id: "keywords", label: "Keyword Opportunity", code: "02" },
    { id: "qa", label: "85/100 QA Gate", code: "03" },
    { id: "gsc", label: "Search Console Loop", code: "04" },
  ];

  return (
    <div className="border border-[#E2E0D8] bg-white">
      {/* Minimal Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E0D8] px-5 py-3">
        <div className="flex overflow-x-auto gap-6">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-2 py-1 text-xs font-medium transition cursor-pointer ${
                  active
                    ? "text-[#111110] underline decoration-[#14532D] decoration-2 underline-offset-[14px]"
                    : "text-[#78716C] hover:text-[#111110]"
                }`}
              >
                <span className="font-mono text-[10px] text-[#78716C]">{t.code}</span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[11px] text-[#14532D]">
          SUPERVISED MODE • ACTIVE
        </span>
      </div>

      {/* Dense Data Body */}
      <div className="p-6">
        {tab === "audit" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4 border-b pb-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8 border-[#E2E0D8]">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#78716C]">
                Health Score
              </p>
              <p className="mt-2 text-5xl font-semibold tracking-tight tabular-nums text-[#111110]">
                81<span className="text-xl font-normal text-[#78716C]">/100</span>
              </p>
              <p className="mt-2 text-xs text-[#57534E]">
                42 pages sampled • 9 deterministic checks evaluated • 1 unknown (CrUX) excluded
              </p>
              <div className="mt-6 space-y-2 border-t border-[#E2E0D8] pt-4 text-xs text-[#57534E]">
                <div className="flex justify-between">
                  <span>HTTPS & HSTS</span>
                  <span className="font-mono text-[#14532D]">PASS</span>
                </div>
                <div className="flex justify-between">
                  <span>Canonical coverage</span>
                  <span className="font-mono text-[#14532D]">PASS</span>
                </div>
                <div className="flex justify-between">
                  <span>Field Core Web Vitals</span>
                  <span className="font-mono text-[#78716C]">UNKNOWN</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#78716C] mb-3">
                Prioritized Findings
              </p>
              <div className="divide-y divide-[#E2E0D8] border-t border-[#E2E0D8]">
                {[
                  {
                    sev: "HIGH",
                    title: "Missing meta description on 6 /integrations/* pages",
                    evidence: "Empty <meta name=\"description\"> • GSC CTR 1.1%",
                  },
                  {
                    sev: "MED",
                    title: "9 diagram images missing alt attributes",
                    evidence: "/blog/k8s-rightsizing • 9 of 14 <img> elements",
                  },
                  {
                    sev: "MED",
                    title: "Low internal link depth to /pricing",
                    evidence: "Only 2 contextual links from informational guides",
                  },
                ].map((row) => (
                  <div key={row.title} className="flex items-start justify-between gap-4 py-3.5 text-xs">
                    <div>
                      <p className="font-medium text-[#111110]">{row.title}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#78716C]">{row.evidence}</p>
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-[#57534E]">
                      {row.sev}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "keywords" && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs text-[#57534E]">
              <span>
                Google Ads <code className="font-mono">KeywordPlanIdeaService</code> + Search Console
              </span>
              <span className="font-mono text-[11px]">
                Score = 20% Demand + 30% Relevance + 20% Intent + 20% Feasibility + 10% Gap
              </span>
            </div>
            <div className="overflow-x-auto border-t border-[#E2E0D8]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E0D8] text-[#78716C]">
                  <tr>
                    <th className="py-2.5 pr-4 font-medium">Keyword</th>
                    <th className="py-2.5 px-4 font-medium">Tail / Intent</th>
                    <th className="py-2.5 px-4 font-medium">Searches</th>
                    <th className="py-2.5 px-4 font-medium">Org. KD</th>
                    <th className="py-2.5 pl-4 font-medium text-right">Opportunity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E0D8]">
                  {[
                    {
                      kw: "b2b saas seo automation",
                      cls: "long-tail / informational",
                      vol: "1,900",
                      kd: "34",
                      score: "82",
                    },
                    {
                      kw: "kubernetes cost optimization software",
                      cls: "long-tail / commercial",
                      vol: "2,400",
                      kd: "48",
                      score: "79",
                    },
                    {
                      kw: "how to reduce aws nat gateway costs",
                      cls: "long-tail / informational",
                      vol: "1,300",
                      kd: "22",
                      score: "84",
                    },
                  ].map((r) => (
                    <tr key={r.kw}>
                      <td className="py-3 pr-4 font-medium text-[#111110]">{r.kw}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#57534E]">{r.cls}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{r.vol}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{r.kd}/100</td>
                      <td className="py-3 pl-4 font-mono font-semibold tabular-nums text-right text-[#14532D]">
                        {r.score}/100
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "qa" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 border-b pb-6 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-8 border-[#E2E0D8]">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#78716C]">
                Independent QA Gate
              </p>
              <p className="mt-2 text-4xl font-semibold tabular-nums text-[#14532D]">
                91<span className="text-lg font-normal text-[#78716C]">/100</span>
              </p>
              <p className="mt-1 text-xs text-[#57534E]">
                Threshold: 85/100 • Hard-fail blocks unverified claims & missing citations
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-2 gap-x-8 gap-y-3 text-xs">
              {[
                { label: "Factual Evidence (25%)", val: "94" },
                { label: "Search Intent (20%)", val: "90" },
                { label: "Originality (20%)", val: "91" },
                { label: "Business Relevance (15%)", val: "92" },
                { label: "Readability (10%)", val: "89" },
                { label: "On-Page SEO (10%)", val: "90" },
              ].map((m) => (
                <div key={m.label} className="flex items-center justify-between border-b border-[#E2E0D8] pb-2">
                  <span className="text-[#57534E]">{m.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-[#111110]">{m.val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "gsc" && (
          <div className="grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7">
              <div className="flex items-baseline justify-between mb-3">
                <p className="text-xs font-medium text-[#111110]">
                  Non-Branded Organic Impressions (28d vs Prior Period)
                </p>
                <span className="font-mono text-xs font-semibold text-[#14532D]">+28.4%</span>
              </div>
              <svg viewBox="0 0 420 110" className="w-full h-28 border-b border-[#E2E0D8]">
                <polyline
                  fill="none"
                  stroke="#D6D3CD"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  points="0,95 70,90 140,88 210,80 280,82 350,74 420,70"
                />
                <polyline
                  fill="none"
                  stroke="#14532D"
                  strokeWidth="2"
                  points="0,90 70,80 140,70 210,58 280,45 350,30 420,16"
                />
              </svg>
            </div>
            <div className="lg:col-span-5 space-y-3 text-xs">
              <div className="border-l-2 border-[#14532D] pl-3">
                <p className="font-medium text-[#111110]">Striking-Distance Refresh Queued</p>
                <p className="mt-0.5 text-[#57534E]">
                  <code className="font-mono">/blog/finops-checklist</code> at avg pos 11.8 across 4,120 impressions.
                </p>
              </div>
              <div className="border-l-2 border-amber-700 pl-3">
                <p className="font-medium text-[#111110]">Low CTR Metadata Review</p>
                <p className="mt-0.5 text-[#57534E]">
                  <code className="font-mono">/integrations/kubernetes</code> at 1.38% CTR across 6,820 impressions.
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
    <div className="grid gap-10 border border-[#E2E0D8] bg-white p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
      <div className="lg:col-span-7 space-y-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#78716C]">
            Cost Model
          </p>
          <h3 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-[#111110]">
            Compare against agency retainers and fragmented tools
          </h3>
        </div>

        <div className="space-y-5">
          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#57534E]">QA-verified articles per month</span>
              <span className="font-mono font-semibold tabular-nums">{articlesPerMonth}</span>
            </div>
            <input
              type="range"
              min={2}
              max={12}
              value={articlesPerMonth}
              onChange={(e) => setArticlesPerMonth(Number(e.target.value))}
              className="w-full accent-[#14532D] cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#57534E]">Current monthly SEO spend</span>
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
              className="w-full accent-[#14532D] cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10 border-[#E2E0D8]">
        <p className="font-mono text-[11px] uppercase tracking-wider text-[#78716C]">
          Recommended Tier
        </p>
        <p className="mt-1 text-lg font-semibold text-[#111110]">
          {recommendedPlan.name} — ${recommendedPlan.cost}/month
        </p>
        <p className="mt-6 font-mono text-[11px] uppercase tracking-wider text-[#78716C]">
          Estimated Annual Savings
        </p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-[#14532D]">
          ${annualSavings.toLocaleString()}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-[#57534E]">
          Includes crawl & audit, verified keyword metrics, 85/100 QA gate, WordPress publishing,
          and Search Console reporting.
        </p>
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: "How does StrataRank prevent hallucinated SEO metrics and generic AI copy?",
    a: "Keyword volume comes from Google Ads KeywordPlanIdeaService, performance data comes from Google Search Console, and every article must pass an independent 85/100 QA gate with traceable sources.",
  },
  {
    q: "Do you substitute Google Ads advertiser competition for organic difficulty?",
    a: "No. Advertiser competition reflects paid bidding, not organic SERP strength. Missing organic difficulty signals are flagged as reduced confidence.",
  },
  {
    q: "Can the system make unrestricted changes to a live WordPress site?",
    a: "No. Supervised mode is the default. Writes use idempotency keys, pre-write snapshots, and read-back verification. High-risk changes always require explicit approval.",
  },
  {
    q: "Do you guarantee rankings or traffic increases?",
    a: "No. StrataRank guarantees disciplined, evidence-backed execution and transparent measurement rather than artificial ranking promises.",
  },
];

export function LandingFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E2E0D8] border-y border-[#E2E0D8]">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="py-5">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="text-sm font-medium text-[#111110]">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#78716C] transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#57534E]">
                {item.a}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
