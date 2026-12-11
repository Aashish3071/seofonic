import React from "react";
import { CheckCircle2, Globe, Lock, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function HeroProductStage() {
  return (
    <div className="relative mx-auto mt-14 max-w-6xl">
      {/* Soft Gradient Halo Behind Stage */}
      <div
        className="pointer-events-none absolute -inset-4 rounded-3xl opacity-45 blur-2xl"
        style={{
          background:
            "linear-gradient(135deg, rgba(99,102,241,0.28) 0%, rgba(168,85,247,0.22) 50%, rgba(6,182,212,0.22) 100%)",
        }}
      />

      <div className="relative rounded-3xl border border-indigo-200/70 bg-white/95 p-4 sm:p-6 shadow-[0_25px_80px_-15px_rgba(79,70,229,0.2)] backdrop-blur-xl text-left">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-bold text-xs">
              S
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900">
                Seofonic Command Center • acmecloudops.com
              </p>
              <p className="text-[11px] text-slate-500">
                Google Ads Explorer + Search Console Connected
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="success">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Supervised Mode Active
            </Badge>
          </div>
        </div>

        {/* Rich 3-Column Visual Stage */}
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Left: Gradient Area Chart (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-100 bg-gradient-to-b from-indigo-50/40 to-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-500">Non-Branded Impressions</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">15,410</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <TrendingUp className="h-3.5 w-3.5" />
                +28.4%
              </span>
            </div>

            <svg viewBox="0 0 360 130" className="mt-4 w-full h-32 overflow-visible">
              <defs>
                <linearGradient id="heroAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#6366F1" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="heroLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4F46E5" />
                  <stop offset="50%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
              <path
                d="M0,108 C55,98 85,84 135,76 C185,68 220,42 275,30 C315,22 335,16 360,10 L360,125 L0,125 Z"
                fill="url(#heroAreaGrad)"
              />
              <path
                d="M0,108 C55,98 85,84 135,76 C185,68 220,42 275,30 C315,22 335,16 360,10"
                fill="none"
                stroke="url(#heroLineGrad)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="135" cy="76" r="4" fill="#4F46E5" stroke="#fff" strokeWidth="2" />
              <circle cx="275" cy="30" r="4" fill="#7C3AED" stroke="#fff" strokeWidth="2" />
              <circle cx="360" cy="10" r="5" fill="#06B6D4" stroke="#fff" strokeWidth="2" />
            </svg>

            <div className="mt-2 flex justify-between text-[10px] font-mono text-slate-400">
              <span>Nov 14</span>
              <span>Nov 28</span>
              <span>Dec 12</span>
            </div>
          </div>

          {/* Center: Health Gauge + Cluster Illustration (3 cols) */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-4">
            <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs flex items-center gap-4">
              <svg viewBox="0 0 80 80" className="h-16 w-16 -rotate-90 shrink-0">
                <defs>
                  <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#4F46E5" />
                    <stop offset="100%" stopColor="#10B981" />
                  </linearGradient>
                </defs>
                <circle cx="40" cy="40" r="32" fill="none" stroke="#F1F5F9" strokeWidth="8" />
                <circle
                  cx="40"
                  cy="40"
                  r="32"
                  fill="none"
                  stroke="url(#gaugeGrad)"
                  strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 32 * 0.81} ${2 * Math.PI * 32}`}
                  strokeLinecap="round"
                />
              </svg>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Site Health</p>
                <p className="text-xl font-bold tabular-nums text-slate-900">81/100</p>
                <p className="text-[10px] text-amber-600 font-medium">1 unknown excluded</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-gradient-to-br from-violet-600 to-indigo-700 p-4 text-white">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-indigo-100">Independent QA</span>
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums">91 / 100</p>
              <p className="mt-1 text-[11px] text-indigo-100">
                Passed 85/100 gate • 3 verified sources
              </p>
            </div>
          </div>

          {/* Right: Live Agent Execution Feed (4 cols) */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-800">Autonomous Pipeline Activity</p>
            {[
              {
                icon: Globe,
                title: "Crawled 42 pages (SSRF verified)",
                sub: "Found 6 missing meta descriptions",
                tone: "text-indigo-600 bg-indigo-50",
              },
              {
                icon: CheckCircle2,
                title: "Scored 120 keywords via Google Ads",
                sub: "Top opp: b2b saas seo automation (82/100)",
                tone: "text-emerald-600 bg-emerald-50",
              },
              {
                icon: Lock,
                title: "WordPress Draft #4821 Ready",
                sub: "Awaiting human approval in Queue",
                tone: "text-violet-600 bg-violet-50",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-3"
                >
                  <div className={`rounded-lg p-2 ${item.tone}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CapabilitiesBento() {
  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Large Bento 1: Keyword Cluster SVG Map (7 cols) */}
      <Card className="lg:col-span-7 p-6 sm:p-8 bg-gradient-to-br from-white via-white to-indigo-50/50">
        <Badge variant="gradient">Verified Demand Engine</Badge>
        <h3 className="mt-4 text-xl font-bold tracking-tight text-slate-950">
          Semantic keyword clustering without guesswork
        </h3>
        <p className="mt-2 text-sm text-slate-600 max-w-lg">
          Pulls real monthly search volumes from Google Ads KeywordPlanIdeaService,
          separates advertiser competition from organic difficulty, and maps clusters to
          existing or net-new pages.
        </p>

        {/* Custom Cluster Node SVG Illustration */}
        <div className="mt-6 rounded-xl border border-indigo-100 bg-white p-4">
          <svg viewBox="0 0 520 150" className="w-full h-36">
            <line x1="110" y1="75" x2="250" y2="35" stroke="#C7D2FE" strokeWidth="2" />
            <line x1="110" y1="75" x2="250" y2="75" stroke="#C7D2FE" strokeWidth="2" />
            <line x1="110" y1="75" x2="250" y2="115" stroke="#C7D2FE" strokeWidth="2" />
            <line x1="250" y1="35" x2="400" y2="50" stroke="#DDD6FE" strokeWidth="2" strokeDasharray="4 4" />
            <line x1="250" y1="115" x2="400" y2="105" stroke="#DDD6FE" strokeWidth="2" strokeDasharray="4 4" />

            <rect x="20" y="54" width="140" height="42" rx="10" fill="#4F46E5" />
            <text x="90" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600">
              SEO Automation
            </text>
            <text x="90" y="87" textAnchor="middle" fill="#E0E7FF" fontSize="10">
              Cluster Score: 84/100
            </text>

            <rect x="210" y="18" width="150" height="32" rx="8" fill="#EEF2FF" stroke="#C7D2FE" />
            <text x="285" y="38" textAnchor="middle" fill="#3730A3" fontSize="10" fontWeight="600">
              b2b saas seo (1,900/mo)
            </text>

            <rect x="210" y="59" width="150" height="32" rx="8" fill="#F5F3FF" stroke="#DDD6FE" />
            <text x="285" y="79" textAnchor="middle" fill="#5B21B6" fontSize="10" fontWeight="600">
              k8s cost software (2,400/mo)
            </text>

            <rect x="210" y="100" width="150" height="32" rx="8" fill="#ECFEFF" stroke="#A5F3FC" />
            <text x="285" y="120" textAnchor="middle" fill="#155E75" fontSize="10" fontWeight="600">
              aws nat savings (1,300/mo)
            </text>

            <rect x="385" y="34" width="115" height="32" rx="8" fill="#ECFDF5" stroke="#A7F3D0" />
            <text x="442" y="54" textAnchor="middle" fill="#065F46" fontSize="10" fontWeight="600">
              New Pillar Page
            </text>

            <rect x="385" y="88" width="115" height="32" rx="8" fill="#FFFBEB" stroke="#FDE68A" />
            <text x="442" y="108" textAnchor="middle" fill="#92400E" fontSize="10" fontWeight="600">
              Refresh Pos #11.8
            </text>
          </svg>
        </div>
      </Card>

      {/* Bento 2: 85/100 QA Gate (5 cols) */}
      <Card className="lg:col-span-5 p-6 sm:p-8 bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 text-white border-indigo-900">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-cyan-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Independent QA Gate
        </span>
        <h3 className="mt-4 text-xl font-bold tracking-tight">
          85/100 mandatory pass score
        </h3>
        <p className="mt-2 text-sm text-indigo-100/80">
          A separate evaluation model blocks fabricated sources, plagiarism, and thin copy
          before drafts ever reach your approval queue.
        </p>

        <div className="mt-6 space-y-3 text-xs">
          {[
            { label: "Factual Evidence (25%)", val: 94, color: "bg-emerald-400" },
            { label: "Search Intent (20%)", val: 90, color: "bg-cyan-400" },
            { label: "Originality (20%)", val: 91, color: "bg-violet-400" },
            { label: "On-Page SEO (10%)", val: 90, color: "bg-indigo-400" },
          ].map((bar) => (
            <div key={bar.label}>
              <div className="flex justify-between mb-1 text-indigo-100">
                <span>{bar.label}</span>
                <span className="font-mono font-bold">{bar.val}/100</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.val}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Bottom 3 Bento Cards (4 cols each) */}
      <Card className="lg:col-span-4 p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          SSRF-Safe Crawler
        </p>
        <h3 className="mt-2 text-base font-bold text-slate-900">
          DNS & redirect protection
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Validates resolved IPv4/IPv6 addresses on every hop, respects robots.txt, and
          never marks unknown checks as passed.
        </p>
      </Card>

      <Card className="lg:col-span-4 p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-violet-600">
          WordPress REST API
        </p>
        <h3 className="mt-2 text-base font-bold text-slate-900">
          Idempotent publish & rollback
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Uses idempotency keys, pre-write snapshots, read-back verification, and Yoast /
          Rank Math meta compatibility.
        </p>
      </Card>

      <Card className="lg:col-span-4 p-6">
        <p className="text-xs font-bold uppercase tracking-wider text-cyan-700">
          Search Console Loop
        </p>
        <h3 className="mt-2 text-base font-bold text-slate-900">
          CTR & decay triggers
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Equivalent-period comparisons surface high-impression/low-CTR pages and
          positions 11–20 with cooldown protection.
        </p>
      </Card>
    </div>
  );
}
