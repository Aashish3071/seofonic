import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingAuditHero } from "@/components/LandingAuditHero";
import {
  LandingFaq,
  ProductShowcase,
  RoiCalculator,
} from "@/components/ProductShowcase";

const PRICING_TIERS = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    note: "Validation",
    description: "Run an evidence-backed audit and test one trial article.",
    features: [
      "1 website workspace",
      "Basic technical audit (< 5 min)",
      "Limited keyword discovery",
      "1 trial SEO article with QA report",
    ],
    cta: "Start free audit",
    featured: false,
  },
  {
    name: "Starter",
    price: "$19",
    period: "/mo",
    note: "MVP Core",
    description: "Consistent monthly publishing with Search Console sync.",
    features: [
      "1 website workspace",
      "4 QA-verified articles / month",
      "Google Search Console sync",
      "Supervised WordPress publishing",
      "Monthly performance reporting",
    ],
    cta: "Select Starter",
    featured: false,
  },
  {
    name: "Growth",
    price: "$39",
    period: "/mo",
    note: "Recommended",
    description: "Full strategic execution, competitor gaps, and refresh loops.",
    features: [
      "1 website workspace",
      "12 QA-verified articles / month",
      "Advanced competitor gap analysis",
      "Content decay & refresh triggers",
      "Weekly Search Console reporting",
    ],
    cta: "Select Growth",
    featured: true,
  },
  {
    name: "Agency",
    price: "$99",
    period: "/mo",
    note: "Roadmap V2.1",
    description: "Multi-client workspaces and consolidated team approvals.",
    features: [
      "5 website workspaces",
      "30 QA-verified articles / month",
      "Multi-client reporting",
      "Owner / editor / viewer roles",
    ],
    cta: "Join waitlist",
    featured: false,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-[#0A0A0B]">
      {/* Dark Obsidian Header & Hero */}
      <div className="relative bg-[#0A0A0B] text-white overflow-hidden">
        {/* Subtle radial ambient glow */}
        <div
          className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full opacity-25 blur-[120px]"
          style={{
            background: "radial-gradient(circle, #10B981 0%, transparent 70%)",
          }}
        />

        <header className="relative z-40 border-b border-white/10 bg-[#0A0A0B]/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link href="/" aria-label="Seofonic Home">
              <BrandLogo theme="dark" />
            </Link>
            <nav className="hidden items-center gap-8 text-xs font-medium text-zinc-400 md:flex">
              <a href="#inspector" className="hover:text-white transition">
                Inspector
              </a>
              <a href="#architecture" className="hover:text-white transition">
                Architecture
              </a>
              <a href="#pricing" className="hover:text-white transition">
                Pricing
              </a>
              <a href="#faq" className="hover:text-white transition">
                FAQ
              </a>
            </nav>
            <div className="flex items-center gap-4">
              <Link
                href="/app"
                className="text-xs font-medium text-zinc-300 hover:text-white transition"
              >
                Workspace
              </Link>
              <Link
                href="/app"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-[#0A0A0B] hover:bg-zinc-200 transition"
              >
                Open Demo
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative z-10 mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-24">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
                Autonomous, Supervised SEO Platform
              </p>
              <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-[54px] sm:leading-[1.06]">
                Your AI SEO employee—grounded in real search data, not guesswork.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                Seofonic connects technical crawling, Google Ads keyword demand, 30-day
                planning, an 85/100 independent QA gate, idempotent WordPress publishing, and
                Search Console analytics into one accountable system.
              </p>
              <LandingAuditHero />
            </div>

            <div className="lg:col-span-4 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 border-white/10 space-y-6">
              <div>
                <p className="font-mono text-xs text-zinc-500">QA PASS THRESHOLD</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-white">85 / 100</p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Hard-fail blocks fabricated sources and unverified claims.
                </p>
              </div>
              <div className="border-t border-white/10 pt-5">
                <p className="font-mono text-xs text-zinc-500">PUBLISHING SAFETY</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-white">Supervised</p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Idempotency keys, pre-write snapshots, and read-back verification.
                </p>
              </div>
              <div className="border-t border-white/10 pt-5">
                <p className="font-mono text-xs text-zinc-500">WORKSPACE MODULES</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-white">11 Views</p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Audit, Keywords, Competitors, Content, Calendar, Tasks & GSC.
                </p>
              </div>
            </div>
          </div>

          {/* Live Dark Inspector */}
          <div id="inspector" className="mt-16">
            <ProductShowcase />
          </div>
        </section>
      </div>

      {/* Architectural Narrative Sections */}
      <section id="architecture" className="border-b border-[#E4E4E7] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-wider text-[#059669]">
                System Architecture
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-[-0.02em] text-[#0A0A0B]">
                Deterministic where precision matters. AI where synthesis helps.
              </h2>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#E4E4E7] border-t border-[#E4E4E7]">
              {[
                {
                  num: "01",
                  title: "SSRF-Protected Crawling & Business Profile",
                  body: "Validates resolved DNS and IPv4/IPv6 ranges before every fetch and redirect. Separates verified HTML facts from unconfirmed business assumptions.",
                },
                {
                  num: "02",
                  title: "Verified Demand & Opportunity Scoring",
                  body: "Queries Google Ads KeywordPlanIdeaService behind an Explorer-quota cache. Computes a 0–100 Opportunity Score without ever substituting advertiser competition for organic difficulty.",
                },
                {
                  num: "03",
                  title: "30-Day Strategy & Independent QA Gate",
                  body: "Maps technical fixes, topic clusters, and content refreshes to Search Console baselines. Every article is scored across 6 weighted dimensions before entering the approval queue.",
                },
                {
                  num: "04",
                  title: "Idempotent WordPress & Search Console Loop",
                  body: "Publishes drafts and Yoast/Rank Math metadata safely with rollback support, then monitors equivalent-period CTR, striking-distance ranks (11–20), and decay.",
                },
              ].map((item) => (
                <div key={item.num} className="grid gap-4 py-6 sm:grid-cols-12">
                  <span className="font-mono text-xs text-[#71717A] sm:col-span-2">
                    {item.num}
                  </span>
                  <div className="sm:col-span-10">
                    <h3 className="text-base font-semibold text-[#0A0A0B]">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ROI Calculator */}
      <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6">
        <RoiCalculator />
      </section>

      {/* Pricing Matrix */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#059669]">
              Pricing
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">
              Predictable tiers with atomic quota protection
            </h2>
          </div>
          <p className="text-xs text-[#52525B] max-w-xs">
            No guaranteed rankings or traffic claims. Cancel or adjust tiers at any time.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-4">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-2xl border p-6 transition ${
                tier.featured
                  ? "border-[#0A0A0B] bg-[#0A0A0B] text-white shadow-xl"
                  : "border-[#E4E4E7] bg-white text-[#0A0A0B]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{tier.name}</h3>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      tier.featured ? "text-emerald-400 font-semibold" : "text-[#71717A]"
                    }`}
                  >
                    {tier.note}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline gap-0.5">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {tier.price}
                  </span>
                  <span className={`text-xs ${tier.featured ? "text-zinc-400" : "text-[#71717A]"}`}>
                    {tier.period}
                  </span>
                </div>

                <p
                  className={`mt-2.5 text-xs leading-relaxed ${
                    tier.featured ? "text-zinc-400" : "text-[#52525B]"
                  }`}
                >
                  {tier.description}
                </p>

                <ul
                  className={`mt-6 space-y-2.5 border-t pt-5 ${
                    tier.featured ? "border-white/10" : "border-[#E4E4E7]"
                  }`}
                >
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs">
                      <Check
                        className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                          tier.featured ? "text-emerald-400" : "text-[#059669]"
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/app"
                className={`mt-8 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                  tier.featured
                    ? "bg-emerald-500 text-[#0A0A0B] hover:bg-emerald-400"
                    : "border border-[#E4E4E7] bg-[#FAFAFA] text-[#0A0A0B] hover:bg-[#F4F4F5]"
                }`}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#71717A] mb-6">
          Frequently Asked Questions
        </p>
        <LandingFaq />
      </section>

      {/* Dark Footer */}
      <footer className="border-t border-white/10 bg-[#0A0A0B] text-zinc-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 text-xs sm:flex-row sm:px-6">
          <BrandLogo size="sm" theme="dark" />
          <div className="flex items-center gap-6">
            <Link href="/app" className="hover:text-white transition">
              Workspace
            </Link>
            <a href="#pricing" className="hover:text-white transition">
              Pricing
            </a>
            <span>Seofonic V1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
