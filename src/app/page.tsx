import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingAuditHero } from "@/components/LandingAuditHero";
import {
  ComparisonMatrix,
  LandingFaq,
  PlatformPillarHub,
  PricingSection,
  SolutionsByRole,
} from "@/components/SeofonicShowcase";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Announcement Strip */}
      <div className="bg-slate-950 px-4 py-2 text-center text-xs text-slate-300">
        <span>Seofonic V1.0 • </span>
        <Link href="/app" className="font-medium text-white underline underline-offset-4 hover:text-indigo-300">
          Explore the 11-module supervised AI SEO workspace →
        </Link>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Seofonic Home">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#platform" className="hover:text-slate-900 transition">
              Platform
            </a>
            <a href="#solutions" className="hover:text-slate-900 transition">
              Solutions
            </a>
            <a href="#compare" className="hover:text-slate-900 transition">
              Compare
            </a>
            <a href="#pricing" className="hover:text-slate-900 transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-900 transition">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
            >
              Open Workspace
            </Link>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* Centered High-Clarity Hero */}
      <section className="border-b border-slate-200/80 bg-gradient-to-b from-slate-50 to-white">
        <div className="mx-auto max-w-6xl px-4 pt-16 pb-16 sm:px-6 sm:pt-20 sm:pb-20 text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-indigo-600">
            AI SEO Employee • Built for Organic Growth
          </p>
          <h1 className="mx-auto mt-4 max-w-4xl text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl sm:leading-[1.08]">
            Turn search intent into verified rankings—without the agency retainer.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Seofonic unifies technical crawling, Google Ads keyword demand, 30-day
            strategy, an 85/100 independent QA gate, WordPress publishing, and Search
            Console optimization in one supervised platform.
          </p>

          <LandingAuditHero />

          {/* Platform 5-Pillar Interactive Hub */}
          <div id="platform" className="mt-16 text-left">
            <PlatformPillarHub />
          </div>
        </div>
      </section>

      {/* 3-Step Workflow Strip */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600">
            How Seofonic Works
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            From raw domain to compounding traffic in three steps
          </h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              step: "STEP 01",
              title: "Audit & Verify Profile",
              desc: "Crawl your website safely, score technical health transparently, and confirm your business positioning and audience.",
            },
            {
              step: "STEP 02",
              title: "Approve 30-Day Strategy",
              desc: "Review Opportunity-Scored keyword clusters, competitor gaps, and 85/100 QA-verified article drafts in your queue.",
            },
            {
              step: "STEP 03",
              title: "Publish & Optimize Loop",
              desc: "Push idempotent drafts to WordPress and let Search Console triggers surface CTR and striking-distance wins.",
            },
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <span className="font-mono text-xs font-bold text-indigo-600">{s.step}</span>
              <h3 className="mt-2 text-lg font-bold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Solutions by Role */}
      <section id="solutions" className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl mb-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Built for Teams
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              Structured workflows for every growth stage
            </h2>
          </div>
          <SolutionsByRole />
        </div>
      </section>

      {/* Comparison Matrix */}
      <section id="compare" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Why Seofonic
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Accountable execution vs. generic AI writers
          </h2>
        </div>
        <ComparisonMatrix />
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Pricing
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              Simple, transparent plans with atomic quotas
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Start free with a live technical audit and trial article. No guaranteed rankings claims.
            </p>
          </div>
          <PricingSection />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-950 mb-8">
          Frequently Asked Questions
        </h2>
        <LandingFaq />
      </section>

      {/* Final Conversion Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl bg-slate-950 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
          <h2 className="text-2xl font-bold tracking-tight sm:text-4xl">
            Put your organic search on supervised autopilot.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
            Explore the 11-module workspace, run a live SSRF-safe website audit, or test the
            85/100 independent QA gate right now.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition"
            >
              Launch Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#pricing"
              className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-900 transition"
            >
              View Pricing
            </a>
          </div>
        </div>
      </section>

      {/* Structured Multi-Column SaaS Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-5 sm:px-6">
          <div className="lg:col-span-2 space-y-3">
            <BrandLogo size="sm" />
            <p className="max-w-xs leading-relaxed text-slate-500">
              Evidence-backed AI SEO Employee for SMBs, startups, and content teams.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Platform</p>
            <a href="#platform" className="block hover:text-slate-900">Site Audit & Profile</a>
            <a href="#platform" className="block hover:text-slate-900">Keyword Engine</a>
            <a href="#platform" className="block hover:text-slate-900">85/100 QA Gate</a>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Solutions</p>
            <a href="#solutions" className="block hover:text-slate-900">SaaS & Startups</a>
            <a href="#solutions" className="block hover:text-slate-900">Content Teams</a>
            <a href="#compare" className="block hover:text-slate-900">Compare</a>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Product</p>
            <Link href="/app" className="block hover:text-slate-900">Live Workspace</Link>
            <a href="#pricing" className="block hover:text-slate-900">Pricing</a>
            <a href="#faq" className="block hover:text-slate-900">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
