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
    <div className="min-h-screen bg-[#F8F7F4] text-[#111110]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E2E0D8] bg-[#F8F7F4]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="StrataRank Home">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-7 text-xs font-medium text-[#57534E] md:flex">
            <a href="#inspector" className="hover:text-[#111110] transition">
              Inspector
            </a>
            <a href="#architecture" className="hover:text-[#111110] transition">
              Architecture
            </a>
            <a href="#pricing" className="hover:text-[#111110] transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#111110] transition">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="text-xs font-medium text-[#57534E] hover:text-[#111110] transition"
            >
              Workspace
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#111110] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#292524] transition"
            >
              Open Demo
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="font-mono text-xs uppercase tracking-widest text-[#14532D]">
              Autonomous, Supervised SEO Platform
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-[#111110] sm:text-[52px] sm:leading-[1.06]">
              Your AI SEO employee—grounded in real search data, not guesswork.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#57534E] sm:text-lg">
              StrataRank connects technical crawling, Google Ads keyword demand, 30-day
              planning, an 85/100 independent QA gate, idempotent WordPress publishing, and
              Search Console analytics into one accountable system.
            </p>
            <LandingAuditHero />
          </div>

          <div className="lg:col-span-4 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8 border-[#E2E0D8] space-y-6">
            <div>
              <p className="font-mono text-xs text-[#78716C]">QA PASS THRESHOLD</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">85 / 100</p>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Hard-fail blocks fabricated sources and unverified claims.
              </p>
            </div>
            <div className="border-t border-[#E2E0D8] pt-5">
              <p className="font-mono text-xs text-[#78716C]">PUBLISHING SAFETY</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">Supervised</p>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Idempotency keys, pre-write snapshots, and read-back verification.
              </p>
            </div>
            <div className="border-t border-[#E2E0D8] pt-5">
              <p className="font-mono text-xs text-[#78716C]">WORKSPACE MODULES</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">11 Views</p>
              <p className="mt-0.5 text-xs text-[#57534E]">
                Audit, Keywords, Competitors, Content, Calendar, Tasks & GSC.
              </p>
            </div>
          </div>
        </div>

        {/* Live Inspector */}
        <div id="inspector" className="mt-16">
          <ProductShowcase />
        </div>
      </section>

      {/* Architectural Narrative Sections */}
      <section id="architecture" className="border-y border-[#E2E0D8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">
                System Architecture
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em]">
                Deterministic where precision matters. AI where synthesis helps.
              </h2>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#E2E0D8] border-t border-[#E2E0D8]">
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
                  <span className="font-mono text-xs text-[#78716C] sm:col-span-2">
                    {item.num}
                  </span>
                  <div className="sm:col-span-10">
                    <h3 className="text-base font-semibold text-[#111110]">{item.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#57534E]">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ROI Calculator */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <RoiCalculator />
      </section>

      {/* Pricing Matrix */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">
              Pricing
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-[-0.02em]">
              Predictable tiers with atomic quota protection
            </h2>
          </div>
          <p className="text-xs text-[#57534E] max-w-xs">
            No guaranteed rankings or traffic claims. Cancel or adjust tiers at any time.
          </p>
        </div>

        <div className="grid border border-[#E2E0D8] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E2E0D8] lg:grid-cols-4">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`flex flex-col justify-between p-6 ${
                tier.featured ? "bg-[#FBFBF9]" : "bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#111110]">{tier.name}</h3>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      tier.featured ? "text-[#14532D] font-semibold" : "text-[#78716C]"
                    }`}
                  >
                    {tier.note}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline gap-0.5">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {tier.price}
                  </span>
                  <span className="text-xs text-[#78716C]">{tier.period}</span>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#57534E]">
                  {tier.description}
                </p>

                <ul className="mt-6 space-y-2 border-t border-[#E2E0D8] pt-5">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-[#292524]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#14532D]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/app"
                className={`mt-8 inline-flex w-full items-center justify-center rounded-md px-3.5 py-2 text-xs font-medium transition ${
                  tier.featured
                    ? "bg-[#14532D] text-white hover:bg-[#166534]"
                    : "border border-[#D6D3CD] bg-white text-[#111110] hover:bg-[#F8F7F4]"
                }`}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mb-6">
          Frequently Asked Questions
        </p>
        <LandingFaq />
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E2E0D8] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-[#78716C] sm:flex-row sm:px-6">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-6">
            <Link href="/app" className="hover:text-[#111110]">
              Workspace
            </Link>
            <a href="#pricing" className="hover:text-[#111110]">
              Pricing
            </a>
            <span>StrataRank V1.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
