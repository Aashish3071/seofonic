"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown } from "lucide-react";

type TabKey = "audit" | "keywords" | "content" | "analytics";

export function WorkspaceCanvas() {
  const [tab, setTab] = useState<TabKey>("audit");

  return (
    <div className="mx-auto max-w-6xl">
      {/* Clean Pill Switcher */}
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        {(
          [
            { id: "audit", label: "Site Audit" },
            { id: "keywords", label: "Keyword Research" },
            { id: "content", label: "Article & QA" },
            { id: "analytics", label: "Search Console" },
          ] as Array<{ id: TabKey; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer ${
              tab === t.id
                ? "bg-[#0D1117] text-white"
                : "bg-[#F4F4F6] text-[#4B5563] hover:bg-[#E5E7EB]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Realistic App Frame */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_24px_60px_-15px_rgba(13,17,23,0.1)] overflow-hidden text-left">
        <div className="grid lg:grid-cols-12">
          {/* App Mini Sidebar */}
          <div className="hidden lg:block lg:col-span-3 border-r border-[#E5E7EB] bg-[#FAFAFC] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Workspace
            </p>
            <p className="mt-1 text-sm font-semibold text-[#0D1117]">acmecloudops.com</p>

            <div className="mt-6 space-y-1 text-xs">
              {(
                [
                  { id: "audit", label: "Technical Audit" },
                  { id: "keywords", label: "Keywords & Clusters" },
                  { id: "content", label: "Content & QA (85+)" },
                  { id: "analytics", label: "Search Console" },
                ] as Array<{ id: TabKey; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left font-medium transition cursor-pointer ${
                    tab === item.id
                      ? "bg-[#EEF2FF] text-[#4338CA]"
                      : "text-[#4B5563] hover:bg-[#F3F4F6]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-8 rounded-xl bg-white border border-[#E5E7EB] p-3.5 text-xs">
              <p className="text-[#6B7280]">Monthly Article Quota</p>
              <p className="mt-1 font-semibold text-[#0D1117]">4 of 12 used</p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                <div className="h-full w-1/3 bg-[#5B46F6]" />
              </div>
            </div>
          </div>

          {/* App Main Canvas */}
          <div className="lg:col-span-9 p-6 sm:p-8">
            {tab === "audit" && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#0D1117]">
                      Technical Site Audit
                    </h3>
                    <p className="text-xs text-[#6B7280]">
                      42 pages crawled • SSRF-verified • 1 unknown check excluded
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold tabular-nums text-[#0D1117]">
                      81/100
                    </span>
                    <Link
                      href="/app"
                      className="rounded-lg bg-[#5B46F6] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#4F46E5]"
                    >
                      Run in App
                    </Link>
                  </div>
                </div>

                <div className="mt-5 divide-y divide-[#F3F4F6] text-xs">
                  {[
                    {
                      issue: "Missing meta description on 6 integration pages",
                      url: "/integrations/kubernetes",
                      sev: "High",
                      sevClass: "text-rose-700 bg-rose-50",
                    },
                    {
                      issue: "9 architecture diagrams missing alt text",
                      url: "/blog/k8s-rightsizing",
                      sev: "Medium",
                      sevClass: "text-amber-700 bg-amber-50",
                    },
                    {
                      issue: "Low internal link depth to pricing page",
                      url: "/pricing",
                      sev: "Medium",
                      sevClass: "text-amber-700 bg-amber-50",
                    },
                  ].map((row) => (
                    <div key={row.issue} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="font-medium text-[#0D1117]">{row.issue}</p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#6B7280]">{row.url}</p>
                      </div>
                      <span className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${row.sevClass}`}>
                        {row.sev}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "keywords" && (
              <div>
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#0D1117]">
                      Keyword Opportunities
                    </h3>
                    <p className="text-xs text-[#6B7280]">
                      Google Ads KeywordPlanIdeaService • Explorer Access
                    </p>
                  </div>
                  <Link
                    href="/app"
                    className="rounded-lg bg-[#5B46F6] px-3.5 py-2 text-xs font-medium text-white"
                  >
                    Add Seed Keyword
                  </Link>
                </div>

                <table className="mt-4 w-full text-left text-xs">
                  <thead className="text-[#6B7280] border-b border-[#F3F4F6]">
                    <tr>
                      <th className="py-2.5 font-medium">Keyword</th>
                      <th className="py-2.5 font-medium">Intent</th>
                      <th className="py-2.5 font-medium">Searches</th>
                      <th className="py-2.5 font-medium text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {[
                      { kw: "b2b saas seo automation", intent: "Informational", vol: "1,900/mo", score: "82" },
                      { kw: "kubernetes cost optimization software", intent: "Commercial", vol: "2,400/mo", score: "79" },
                      { kw: "how to reduce aws nat gateway costs", intent: "Informational", vol: "1,300/mo", score: "84" },
                      { kw: "finops governance checklist", intent: "Informational", vol: "720/mo", score: "86" },
                    ].map((r) => (
                      <tr key={r.kw}>
                        <td className="py-3 font-medium text-[#0D1117]">{r.kw}</td>
                        <td className="py-3 text-[#6B7280]">{r.intent}</td>
                        <td className="py-3 font-mono tabular-nums text-[#374151]">{r.vol}</td>
                        <td className="py-3 text-right font-mono font-semibold text-[#5B46F6]">
                          {r.score}/100
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "content" && (
              <div>
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#0D1117]">
                      How B2B SaaS Teams Automate Technical SEO
                    </h3>
                    <p className="text-xs text-[#6B7280]">
                      1,180 words • 3 verified citations • Ready for WordPress draft
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    QA Passed: 91/100
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-3 text-xs">
                  {[
                    { label: "Factual Evidence (25%)", score: "94/100" },
                    { label: "Search Intent (20%)", score: "90/100" },
                    { label: "Originality (20%)", score: "91/100" },
                    { label: "Business Relevance (15%)", score: "92/100" },
                    { label: "Readability (10%)", score: "89/100" },
                    { label: "On-Page SEO (10%)", score: "90/100" },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg bg-[#FAFAFC] p-3.5 border border-[#F3F4F6]">
                      <p className="text-[#6B7280]">{item.label}</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#0D1117]">{item.score}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "analytics" && (
              <div>
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#0D1117]">
                      Search Console Performance
                    </h3>
                    <p className="text-xs text-[#6B7280]">
                      Last 28 days vs previous 28 days • Non-branded queries
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-emerald-700">
                    +28.4% impressions
                  </span>
                </div>

                <svg viewBox="0 0 540 130" className="mt-6 w-full h-32">
                  <polyline
                    fill="none"
                    stroke="#E5E7EB"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    points="0,110 90,104 180,100 270,92 360,94 450,86 540,80"
                  />
                  <polyline
                    fill="none"
                    stroke="#5B46F6"
                    strokeWidth="2.5"
                    points="0,104 90,92 180,80 270,66 360,52 450,36 540,20"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);

  const tiers = [
    {
      name: "Free",
      monthly: 0,
      description: "Test the platform with a technical audit and one trial article.",
      features: [
        "1 website workspace",
        "Basic technical audit",
        "Limited keyword discovery",
        "1 trial SEO article",
      ],
      cta: "Start free",
      featured: false,
    },
    {
      name: "Starter",
      monthly: 19,
      description: "Steady monthly publishing with Search Console tracking.",
      features: [
        "1 website workspace",
        "4 SEO articles per month",
        "Google Search Console sync",
        "Approved WordPress publishing",
        "Monthly reporting",
      ],
      cta: "Get Starter",
      featured: false,
    },
    {
      name: "Growth",
      monthly: 39,
      description: "Full strategy, competitor gaps, and content refresh loops.",
      features: [
        "1 website workspace",
        "12 SEO articles per month",
        "Competitor gap analysis",
        "Content refresh recommendations",
        "Weekly reporting",
      ],
      cta: "Get Growth",
      featured: true,
    },
    {
      name: "Agency",
      monthly: 99,
      description: "Multi-client workspaces and team approval controls.",
      features: [
        "5 website workspaces",
        "30 SEO articles per month",
        "Multi-client reporting",
        "Owner, editor, viewer roles",
      ],
      cta: "Join waitlist",
      featured: false,
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-center gap-3 mb-10">
        <span className={`text-xs font-medium ${!annual ? "text-[#0D1117]" : "text-[#6B7280]"}`}>
          Monthly
        </span>
        <button
          type="button"
          onClick={() => setAnnual(!annual)}
          aria-label="Toggle annual billing"
          className={`relative h-6 w-11 rounded-full transition cursor-pointer ${
            annual ? "bg-[#5B46F6]" : "bg-[#D1D5DB]"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
              annual ? "left-5.5" : "left-0.5"
            }`}
          />
        </button>
        <span className={`text-xs font-medium ${annual ? "text-[#0D1117]" : "text-[#6B7280]"}`}>
          Annual (Save 20%)
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {tiers.map((tier) => {
          const price =
            tier.monthly === 0
              ? 0
              : annual
              ? Math.round(tier.monthly * 0.8)
              : tier.monthly;

          return (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-2xl p-6 ${
                tier.featured
                  ? "bg-[#0D1117] text-white shadow-xl"
                  : "bg-white border border-[#E5E7EB] text-[#0D1117]"
              }`}
            >
              <div>
                <h3 className="text-base font-semibold">{tier.name}</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tabular-nums">${price}</span>
                  <span className={`text-xs ${tier.featured ? "text-[#9CA3AF]" : "text-[#6B7280]"}`}>
                    /month
                  </span>
                </div>
                <p className={`mt-2.5 text-xs leading-relaxed ${tier.featured ? "text-[#D1D5DB]" : "text-[#6B7280]"}`}>
                  {tier.description}
                </p>

                <ul className={`mt-6 space-y-2.5 border-t pt-5 ${tier.featured ? "border-white/10" : "border-[#F3F4F6]"}`}>
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          tier.featured ? "text-[#A5B4FC]" : "text-[#5B46F6]"
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/app"
                className={`mt-8 inline-flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  tier.featured
                    ? "bg-[#5B46F6] text-white hover:bg-[#4F46E5]"
                    : "bg-[#F4F4F6] text-[#0D1117] hover:bg-[#E5E7EB]"
                }`}
              >
                {tier.cta}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const FAQ_ITEMS = [
  {
    q: "Where does Seofonic get its keyword and traffic data?",
    a: "Search volumes come from the Google Ads KeywordPlanIdeaService API, and clicks, impressions, and average positions come from your connected Google Search Console property.",
  },
  {
    q: "How does the 85/100 QA gate work?",
    a: "Every article draft is scored across factual evidence, search intent, originality, business relevance, readability, and on-page SEO. Drafts without traceable sources or below 85/100 are blocked from publishing.",
  },
  {
    q: "Will Seofonic publish directly to my live WordPress site without permission?",
    a: "No. Supervised mode is enabled by default, so drafts wait for your approval. Publishing uses idempotency keys and pre-write snapshots so you can roll back any change.",
  },
  {
    q: "Do you guarantee rankings or traffic?",
    a: "No. Search rankings depend on competition and algorithm updates. Seofonic focuses on disciplined, evidence-backed execution and clear measurement.",
  },
];

export function LandingFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="py-5">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="text-sm font-semibold text-[#0D1117]">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#6B7280] transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">{item.a}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
