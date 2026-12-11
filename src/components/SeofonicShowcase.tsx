"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  GitBranch,
  Globe,
  Search,
  Sparkles,
  X,
} from "lucide-react";

type PillarId = "audit" | "keywords" | "strategy" | "content" | "analytics";

const PILLARS: Array<{
  id: PillarId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  summary: string;
  bullets: string[];
  metricLabel: string;
  metricValue: string;
}> = [
  {
    id: "audit",
    label: "1. Audit & Profile",
    icon: Search,
    title: "Crawl your site & lock in a verified business profile",
    summary:
      "Seofonic inspects indexability, metadata, headings, canonicals, and schema—while extracting your positioning and audience with source URLs.",
    bullets: [
      "SSRF-protected DNS & redirect validation before every fetch",
      "Unknown checks (e.g. CrUX) are excluded, never faked as passed",
      "Separates verified website facts from unconfirmed assumptions",
    ],
    metricLabel: "Typical Audit Time",
    metricValue: "< 5 min",
  },
  {
    id: "keywords",
    label: "2. Keyword Engine",
    icon: Globe,
    title: "Verified Google Ads demand + Opportunity Scoring",
    summary:
      "Pulls real monthly search volume via KeywordPlanIdeaService, classifies intent and tail type, and scores every opportunity from 0–100.",
    bullets: [
      "Never substitutes advertiser competition for organic difficulty",
      "Maps clusters to existing URLs or proposes new content pages",
      "Flags missing signals with explicit reduced-confidence badges",
    ],
    metricLabel: "Explorer Quota Guard",
    metricValue: "2,880 ops/day",
  },
  {
    id: "strategy",
    label: "3. 30-Day Strategy",
    icon: GitBranch,
    title: "Prioritized 30-day roadmap tied to baseline metrics",
    summary:
      "Turns technical fixes, keyword-page mappings, topic clusters, and internal link opportunities into an approval-ready execution plan.",
    bullets: [
      "Every task links to observed HTML or Search Console evidence",
      "Distinguishes observed facts from hypotheses and causation",
      "Queues high-impact refreshes before net-new content",
    ],
    metricLabel: "Planning Horizon",
    metricValue: "30 Days",
  },
  {
    id: "content",
    label: "4. Content & 85/100 QA",
    icon: FileCheck2,
    title: "Evidence-backed drafting with an independent QA gate",
    summary:
      "Every article flows from topic → intent → research → brief → draft → SEO optimization → independent 6-criteria QA before you ever review it.",
    bullets: [
      "85/100 pass threshold across evidence, intent, originality & SEO",
      "Hard-fail blocks fabricated citations, copied text & thin drafts",
      "Flags YMYL (medical, legal, financial) content for expert review",
    ],
    metricLabel: "Mandatory QA Gate",
    metricValue: "85 / 100",
  },
  {
    id: "analytics",
    label: "5. WordPress & GSC Loop",
    icon: BarChart3,
    title: "Idempotent publishing & continuous Search Console triggers",
    summary:
      "Publish approved drafts to WordPress with pre-write snapshots and rollback, then track clicks, CTR, and striking-distance ranks.",
    bullets: [
      "Idempotency keys & read-back verification prevent duplicates",
      "Detects high-impression/low-CTR pages & positions 11–20",
      "Cooldown windows prevent rewriting pages on short-term noise",
    ],
    metricLabel: "Publish Reliability",
    metricValue: "> 98% target",
  },
];

export function PlatformPillarHub() {
  const [activeId, setActiveId] = useState<PillarId>("audit");
  const active = PILLARS.find((p) => p.id === activeId) ?? PILLARS[0];

  return (
    <div className="space-y-6">
      {/* 5-Pillar Horizontal Selector */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PILLARS.map((p) => {
          const Icon = p.icon;
          const isSelected = p.id === activeId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setActiveId(p.id)}
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition cursor-pointer ${
                isSelected
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isSelected ? "text-white" : "text-indigo-600"}`} />
              <span className="truncate">{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* 2-Panel Interactive Preview */}
      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-12 lg:p-8">
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
              <Sparkles className="h-3 w-3" />
              {active.label}
            </span>
            <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              {active.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{active.summary}</p>
            <ul className="mt-5 space-y-2.5">
              {active.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-xs text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-5">
            <div>
              <p className="text-[11px] font-medium text-slate-500">{active.metricLabel}</p>
              <p className="font-mono text-lg font-bold text-slate-900">{active.metricValue}</p>
            </div>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
            >
              Try in Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Realistic UI Screen */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-50 p-5">
          {activeId === "audit" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-900">Technical Health Score</p>
                  <p className="text-[11px] text-slate-500">42 pages crawled • 1 unknown excluded</p>
                </div>
                <span className="font-mono text-2xl font-bold text-indigo-600">81/100</span>
              </div>
              <div className="space-y-2">
                {[
                  { tag: "HIGH", title: "Missing meta description on 6 /integrations/* pages", status: "Open" },
                  { tag: "MED", title: "9 architecture diagrams missing alt text", status: "Open" },
                  { tag: "VERIFIED", title: "HTTPS, canonicals & Organization JSON-LD active", status: "Passed" },
                ].map((r) => (
                  <div
                    key={r.title}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          r.tag === "HIGH"
                            ? "bg-rose-50 text-rose-700"
                            : r.tag === "MED"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {r.tag}
                      </span>
                      <span className="font-medium text-slate-800">{r.title}</span>
                    </div>
                    <span className="text-slate-500">{r.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeId === "keywords" && (
            <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-800">
                Keyword Opportunity Matrix (FR-005)
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Keyword</th>
                    <th className="px-4 py-2.5 font-medium">Volume</th>
                    <th className="px-4 py-2.5 font-medium">Org. KD</th>
                    <th className="px-4 py-2.5 font-medium text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { kw: "b2b saas seo automation", vol: "1,900", kd: "34", score: "82/100" },
                    { kw: "kubernetes cost optimization", vol: "2,400", kd: "48", score: "79/100" },
                    { kw: "reduce aws nat gateway costs", vol: "1,300", kd: "22", score: "84/100" },
                  ].map((k) => (
                    <tr key={k.kw}>
                      <td className="px-4 py-3 font-medium text-slate-900">{k.kw}</td>
                      <td className="px-4 py-3 font-mono">{k.vol}</td>
                      <td className="px-4 py-3 font-mono">{k.kd}</td>
                      <td className="px-4 py-3 font-mono font-bold text-indigo-600 text-right">
                        {k.score}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeId === "strategy" && (
            <div className="space-y-2.5">
              {[
                { week: "WEEK 1", task: "Fix 6 missing meta descriptions on /integrations/*", impact: "+18–25% CTR lift" },
                { week: "WEEK 2", task: "Publish 'B2B SaaS SEO Automation' (1,900/mo cluster)", impact: "Net-new non-branded traffic" },
                { week: "WEEK 3", task: "Refresh 'FinOps Governance Checklist' (GSC pos #11.8)", impact: "Target top-5 SERP entry" },
              ].map((s) => (
                <div key={s.task} className="rounded-lg border border-slate-200 bg-white p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-indigo-600">{s.week}</span>
                    <span className="text-emerald-700 font-medium">{s.impact}</span>
                  </div>
                  <p className="mt-1.5 font-semibold text-slate-900">{s.task}</p>
                </div>
              ))}
            </div>
          )}

          {activeId === "content" && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Independent QA Gate Scorecard
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  PASSED • 91/100
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { label: "Factual Evidence (25%)", val: 94 },
                  { label: "Search Intent (20%)", val: 90 },
                  { label: "Originality (20%)", val: 91 },
                  { label: "Relevance (15%)", val: 92 },
                ].map((m) => (
                  <div key={m.label} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex justify-between mb-1.5">
                      <span className="text-slate-600">{m.label}</span>
                      <span className="font-mono font-bold">{m.val}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-emerald-600" style={{ width: `${m.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeId === "analytics" && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  28d Non-Branded Impressions (GSC)
                </span>
                <span className="font-mono text-xs font-bold text-emerald-600">+28.4% vs prior</span>
              </div>
              <svg viewBox="0 0 420 110" className="w-full h-28 border-b border-slate-100">
                <polyline
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  points="0,95 70,90 140,88 210,80 280,82 350,74 420,70"
                />
                <polyline
                  fill="none"
                  stroke="#4F46E5"
                  strokeWidth="2.5"
                  points="0,90 70,80 140,70 210,58 280,45 350,30 420,16"
                />
              </svg>
              <p className="text-[11px] text-slate-500">
                2 optimization triggers active: metadata CTR review &amp; striking-distance refresh.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const ROLES = [
  {
    id: "saas",
    label: "SaaS & Startups",
    headline: "Build compounding non-branded pipeline without hiring a $3k/mo agency",
    points: [
      "Target commercial & integration keywords with transparent Opportunity Scores",
      "Auto-map product features and differentiators into verified business profiles",
      "Track striking-distance rankings (11–20) to capture quick-win signups",
    ],
  },
  {
    id: "content",
    label: "Content Teams",
    headline: "Ship 4–12 deeply researched, QA-verified articles every month",
    points: [
      "Replace generic AI drafts with source-cited briefs and 85/100 QA scoring",
      "Preview live Google SERP snippets and edit Markdown before publishing",
      "Push directly to WordPress drafts with Yoast/Rank Math meta and rollback",
    ],
  },
  {
    id: "founders",
    label: "SMB Founders",
    headline: "An AI SEO employee that explains every fix in plain English",
    points: [
      "Run a full technical audit in under 5 minutes with zero SEO expertise required",
      "Approve or reject every proposed action in Supervised Mode",
      "See real Search Console clicks and impressions instead of vanity metrics",
    ],
  },
  {
    id: "agencies",
    label: "Agencies (V2.1)",
    headline: "Manage multi-client workspaces with strict tenant isolation",
    points: [
      "Row-level isolated workspaces for up to 5 websites on the Agency tier",
      "Owner, editor, and viewer permissions for client approvals",
      "Consistent 30-day reporting and audit trails across every account",
    ],
  },
];

export function SolutionsByRole() {
  const [roleId, setRoleId] = useState("saas");
  const current = ROLES.find((r) => r.id === roleId) ?? ROLES[0];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-5">
        {ROLES.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setRoleId(r.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              r.id === roleId
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <h3 className="text-xl font-bold tracking-tight text-slate-900">
            {current.headline}
          </h3>
          <Link
            href="/app"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Explore this workflow in the workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <ul className="lg:col-span-6 space-y-3">
          {current.points.map((pt) => (
            <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ComparisonMatrix() {
  const rows = [
    { feature: "Verified Google Ads search volume", generic: false, agency: true, seofonic: true },
    { feature: "SSRF-safe live technical crawl & audit", generic: false, agency: true, seofonic: true },
    { feature: "Independent 85/100 QA gate with citations", generic: false, agency: false, seofonic: true },
    { feature: "Idempotent WordPress publish & rollback", generic: false, agency: false, seofonic: true },
    { feature: "Google Search Console trigger loop", generic: false, agency: true, seofonic: true },
    { feature: "Starts at $19/month with atomic quotas", generic: true, agency: false, seofonic: true },
  ];

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
          <tr>
            <th className="px-6 py-4">Capability</th>
            <th className="px-6 py-4 text-center">Generic AI Writers</th>
            <th className="px-6 py-4 text-center">Traditional Agencies</th>
            <th className="px-6 py-4 text-center text-indigo-700 bg-indigo-50/60">
              Seofonic V1.0
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
          {rows.map((r) => (
            <tr key={r.feature}>
              <td className="px-6 py-4 font-medium text-slate-900">{r.feature}</td>
              <td className="px-6 py-4 text-center">
                {r.generic ? (
                  <Check className="mx-auto h-4 w-4 text-emerald-600" />
                ) : (
                  <X className="mx-auto h-4 w-4 text-slate-300" />
                )}
              </td>
              <td className="px-6 py-4 text-center">
                {r.agency ? (
                  <Check className="mx-auto h-4 w-4 text-emerald-600" />
                ) : (
                  <X className="mx-auto h-4 w-4 text-slate-300" />
                )}
              </td>
              <td className="px-6 py-4 text-center bg-indigo-50/30">
                <Check className="mx-auto h-4 w-4 text-indigo-600" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PricingSection() {
  const [annual, setAnnual] = useState(false);

  const tiers = [
    {
      name: "Free",
      monthly: 0,
      badge: "Validation",
      description: "Run an evidence-backed audit and test one trial article.",
      features: [
        "1 website workspace",
        "Basic technical audit (< 5 min)",
        "Limited keyword discovery",
        "1 trial SEO article with QA report",
      ],
      cta: "Start Free Audit",
      featured: false,
    },
    {
      name: "Starter",
      monthly: 19,
      badge: "MVP Core",
      description: "Consistent monthly publishing with Search Console sync.",
      features: [
        "1 website workspace",
        "4 QA-verified articles / month",
        "Google Search Console sync",
        "Supervised WordPress publishing",
        "Monthly performance reporting",
      ],
      cta: "Get Started",
      featured: false,
    },
    {
      name: "Growth",
      monthly: 39,
      badge: "Most Popular",
      description: "Full strategic execution, competitor gaps, and refresh loops.",
      features: [
        "1 website workspace",
        "12 QA-verified articles / month",
        "Advanced competitor gap analysis",
        "Content decay & refresh triggers",
        "Weekly Search Console reporting",
      ],
      cta: "Start Growth",
      featured: true,
    },
    {
      name: "Agency",
      monthly: 99,
      badge: "Roadmap V2.1",
      description: "Multi-client workspaces and consolidated team approvals.",
      features: [
        "5 website workspaces",
        "30 QA-verified articles / month",
        "Multi-client reporting",
        "Owner / editor / viewer roles",
      ],
      cta: "Join Waitlist",
      featured: false,
    },
  ];

  return (
    <div>
      <div className="flex items-center justify-center gap-3 mb-10">
        <span className={`text-xs font-medium ${!annual ? "text-slate-900" : "text-slate-500"}`}>
          Monthly
        </span>
        <button
          type="button"
          onClick={() => setAnnual(!annual)}
          aria-label="Toggle annual billing"
          className={`relative h-6 w-11 rounded-full transition cursor-pointer ${
            annual ? "bg-indigo-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
              annual ? "left-5.5" : "left-0.5"
            }`}
          />
        </button>
        <span className={`text-xs font-medium ${annual ? "text-slate-900" : "text-slate-500"}`}>
          Annual <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Save 20%</span>
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        {tiers.map((tier) => {
          const displayPrice =
            tier.monthly === 0
              ? 0
              : annual
              ? Math.round(tier.monthly * 0.8)
              : tier.monthly;

          return (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                tier.featured
                  ? "border-indigo-600 bg-slate-900 text-white shadow-xl ring-1 ring-indigo-600"
                  : "border-slate-200 bg-white text-slate-900"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold">{tier.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      tier.featured
                        ? "bg-indigo-500/20 text-indigo-300"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tier.badge}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tracking-tight tabular-nums">
                    ${displayPrice}
                  </span>
                  <span className={`text-xs ${tier.featured ? "text-slate-400" : "text-slate-500"}`}>
                    /month
                  </span>
                </div>

                <p className={`mt-2.5 text-xs leading-relaxed ${tier.featured ? "text-slate-300" : "text-slate-600"}`}>
                  {tier.description}
                </p>

                <ul className={`mt-6 space-y-2.5 border-t pt-5 ${tier.featured ? "border-slate-800" : "border-slate-100"}`}>
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          tier.featured ? "text-emerald-400" : "text-emerald-600"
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
                    ? "bg-indigo-600 text-white hover:bg-indigo-500"
                    : "border border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100"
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
    q: "How does Seofonic prevent hallucinated SEO metrics and generic AI copy?",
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
    a: "No. Seofonic guarantees disciplined, evidence-backed execution and transparent measurement rather than artificial ranking promises.",
  },
];

export function LandingFaq() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.q} className="p-5 sm:px-6">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
            >
              <span className="text-sm font-semibold text-slate-900">{item.q}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
