import Link from "next/link";
import {
  ArrowRight,
  Check,
  Database,
  FileCheck2,
  GitBranch,
  LineChart,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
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
    period: "/month",
    badge: "Validation",
    description: "Run an evidence-backed site audit and test the supervised pipeline.",
    features: [
      "1 website workspace",
      "Basic technical audit (< 5 min)",
      "Limited keyword discovery",
      "1 trial SEO article with QA report",
    ],
    cta: "Start Free Audit",
    href: "/app",
    highlighted: false,
  },
  {
    name: "Starter",
    price: "$19",
    period: "/month",
    badge: "MVP Core",
    description: "Consistent monthly publishing with Search Console verification.",
    features: [
      "1 website workspace",
      "4 QA-verified SEO articles / month",
      "Google Search Console sync",
      "Approved WordPress publishing + rollback",
      "Monthly performance reporting",
    ],
    cta: "Get Started",
    href: "/app",
    highlighted: false,
  },
  {
    name: "Growth",
    price: "$39",
    period: "/month",
    badge: "Most Popular",
    description: "Full strategic execution, competitor gaps, and content refresh loops.",
    features: [
      "1 website workspace",
      "12 QA-verified SEO articles / month",
      "Advanced competitor & SERP gap analysis",
      "Content decay & refresh recommendations",
      "Weekly Search Console reporting",
    ],
    cta: "Launch Growth",
    href: "/app",
    highlighted: true,
  },
  {
    name: "Agency",
    price: "$99",
    period: "/month",
    badge: "Roadmap V2.1",
    description: "Multi-client workspaces and consolidated reporting for teams.",
    features: [
      "5 website workspaces",
      "30 QA-verified SEO articles / month",
      "Multi-client reporting & approvals",
      "Role-based owner / editor / viewer access",
    ],
    cta: "Join Waitlist",
    href: "/app",
    highlighted: false,
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Website Crawl & Business Profile",
    desc: "SSRF-safe HTML & selective JS crawling builds a verified business profile, separating observed facts from assumptions.",
    icon: Search,
  },
  {
    step: "02",
    title: "Verified Keyword & Opportunity Scoring",
    desc: "Google Ads KeywordPlanIdeaService metrics enriched with intent, tail type, and transparent 0–100 Opportunity Scores.",
    icon: Database,
  },
  {
    step: "03",
    title: "30-Day Prioritized Strategy",
    desc: "Maps technical fixes, topic clusters, refreshes, and internal links to baseline Search Console metrics.",
    icon: GitBranch,
  },
  {
    step: "04",
    title: "85/100 Independent QA Gate",
    desc: "Every draft is scored across 6 weighted criteria. Fabricated citations, copied text, or unverified claims are blocked.",
    icon: FileCheck2,
  },
  {
    step: "05",
    title: "Idempotent WordPress Publishing",
    desc: "Publishes drafts, scheduled posts, and Yoast/Rank Math metadata with pre-write snapshots, read-back checks, and rollback.",
    icon: Lock,
  },
  {
    step: "06",
    title: "Search Console Optimization Loop",
    desc: "Equivalent-period analytics detect high-impression/low-CTR pages, striking-distance ranks (11–20), and content decay.",
    icon: LineChart,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E4E7] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="StrataRank Home">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#52525B] md:flex">
            <a href="#showcase" className="hover:text-[#09090B] transition">
              Product
            </a>
            <a href="#pipeline" className="hover:text-[#09090B] transition">
              Pipeline
            </a>
            <a href="#roi" className="hover:text-[#09090B] transition">
              ROI
            </a>
            <a href="#pricing" className="hover:text-[#09090B] transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#09090B] transition">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm font-medium text-[#09090B] hover:bg-[#F4F4F5] transition"
            >
              Open Workspace
            </Link>
            <Link
              href="/app"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#1E40AF] transition"
            >
              Live Demo
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + Interactive Audit */}
      <section className="relative border-b border-[#E4E4E7] bg-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(#D4D4D8 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white px-3 py-1 text-xs font-medium text-[#52525B] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
              AI SEO Employee • Standalone B2B SaaS V1.0
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-[#09090B] sm:text-5xl sm:leading-[1.08]">
              Evidence-backed SEO execution, from technical audit to published rank.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[#52525B]">
              StrataRank replaces fragmented SEO tools and generic AI writers with one
              structured system: verified keyword demand, 30-day strategy, an 85/100
              independent QA gate, idempotent WordPress publishing, and Search Console
              accountability.
            </p>
            <LandingAuditHero />
          </div>

          {/* Interactive Product Showcase */}
          <div id="showcase" className="mt-14">
            <ProductShowcase />
          </div>
        </div>
      </section>

      {/* Security & Governance Strip */}
      <section className="border-b border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-[#52525B] sm:px-6">
          <span className="inline-flex items-center gap-2 font-medium text-[#09090B]">
            <ShieldCheck className="h-4 w-4 text-[#059669]" />
            Enterprise-grade guardrails built in:
          </span>
          <span>• SSRF & DNS redirect protection</span>
          <span>• Row-level tenant isolation</span>
          <span>• Atomic quota reservation</span>
          <span>• Idempotent WordPress rollback</span>
        </div>
      </section>

      {/* Problem & Differentiation */}
      <section id="differentiation" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            Built for accountability
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Not another generic AI article spinner.
          </h2>
          <p className="mt-3 text-[#52525B]">
            Every recommendation, keyword score, and article draft is grounded in
            traceable sources and backend-enforced approval gates.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
            <p className="font-mono text-xs font-medium text-[#71717A]">01 / VERIFIED DEMAND</p>
            <h3 className="mt-2 text-base font-semibold">No fabricated metrics</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              Pulls real search volume from Google Ads{" "}
              <code className="rounded bg-[#F4F4F5] px-1 py-0.5 text-xs">
                KeywordPlanIdeaService
              </code>{" "}
              and never substitutes advertiser competition for organic difficulty. Missing
              signals are flagged as reduced confidence.
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
            <p className="font-mono text-xs font-medium text-[#71717A]">02 / INDEPENDENT QA</p>
            <h3 className="mt-2 text-base font-semibold">85/100 mandatory pass gate</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              A separate QA pass scores factual evidence (25%), intent (20%), originality
              (20%), relevance (15%), readability (10%), and on-page SEO (10%). Drafts
              without sources are blocked automatically.
            </p>
          </div>
          <div className="rounded-xl border border-[#E4E4E7] bg-white p-6">
            <p className="font-mono text-xs font-medium text-[#71717A]">03 / SUPERVISED CONTROL</p>
            <h3 className="mt-2 text-base font-semibold">Safe publishing & rollback</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              Supervised mode is the default. WordPress writes use idempotency keys,
              pre-write snapshots, read-back verification, and conflict detection—never
              unrestricted site changes.
            </p>
          </div>
        </div>
      </section>

      {/* 6-Stage Pipeline */}
      <section id="pipeline" className="border-y border-[#E4E4E7] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
                System workflow
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Six connected stages in one workspace
              </h2>
            </div>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8] hover:underline"
            >
              Explore the 11-module workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PIPELINE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#71717A]">
                      STAGE {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#1D4ED8]" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-[#09090B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ROI Calculator */}
      <section id="roi" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <RoiCalculator />
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            Transparent Pricing
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            Predictable plans for SMBs, startups, and teams
          </h2>
          <p className="mt-3 text-sm text-[#52525B]">
            Start with a free technical audit and one trial article. Atomic quota
            enforcement prevents surprise AI overages.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-4">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-xl border p-6 ${
                tier.highlighted
                  ? "border-[#1D4ED8] bg-white shadow-md ring-1 ring-[#1D4ED8]/20"
                  : "border-[#E4E4E7] bg-white"
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[#09090B]">{tier.name}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      tier.highlighted
                        ? "bg-[#1D4ED8]/10 text-[#1D4ED8]"
                        : "bg-[#F4F4F5] text-[#52525B]"
                    }`}
                  >
                    {tier.badge}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tabular-nums text-[#09090B]">
                    {tier.price}
                  </span>
                  <span className="text-sm text-[#71717A]">{tier.period}</span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#52525B]">
                  {tier.description}
                </p>

                <ul className="mt-6 space-y-2.5 border-t border-[#E4E4E7] pt-5">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-[#27272A]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#059669]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={tier.href}
                className={`mt-7 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  tier.highlighted
                    ? "bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                    : "border border-[#E4E4E7] bg-[#FAFAFA] text-[#09090B] hover:bg-[#F4F4F5]"
                }`}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-[#71717A]">
          Note: Pricing and quotas reflect V1.0 commercial hypotheses. Organic rankings and
          traffic improvements are never guaranteed; all recommendations distinguish
          observed facts from hypotheses.
        </p>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            FAQ
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            Operational & Compliance Questions
          </h2>
        </div>
        <LandingFaq />
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E4E4E7] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-[#71717A] sm:flex-row sm:px-6">
          <BrandLogo size="sm" />
          <p>
            StrataRank V1.0 • Evidence-backed organic search execution with human oversight.
          </p>
        </div>
      </footer>
    </div>
  );
}
