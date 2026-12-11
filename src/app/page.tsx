import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingAuditHero } from "@/components/LandingAuditHero";
import { CapabilitiesBento, HeroProductStage } from "@/components/SeofonicGraphics";
import {
  LandingFaq,
  PricingSection,
  WorkspaceCanvas,
} from "@/components/SeofonicShowcase";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-slate-950">
      {/* Vibrant Gradient Announcement Strip */}
      <div className="bg-gradient-to-r from-indigo-950 via-violet-950 to-slate-950 px-4 py-2.5 text-center text-xs text-indigo-100">
        <span>Seofonic V1.0 • </span>
        <Link href="/app" className="font-semibold text-white underline underline-offset-4 hover:text-cyan-300">
          Launch the 11-module AI SEO workspace →
        </Link>
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Seofonic Home">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#capabilities" className="hover:text-indigo-600 transition">
              Capabilities
            </a>
            <a href="#workspace" className="hover:text-indigo-600 transition">
              Workspace
            </a>
            <a href="#pricing" className="hover:text-indigo-600 transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-indigo-600 transition">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="text-sm font-medium text-slate-700 hover:text-slate-950 px-3 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/app"
              className="rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:brightness-110 transition"
            >
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* Vibrant Mesh-Gradient Hero */}
      <section className="relative overflow-hidden border-b border-slate-100 pt-16 pb-20 sm:pt-24 sm:pb-28">
        {/* Atmospheric Mesh Gradients */}
        <div
          className="pointer-events-none absolute -top-32 left-1/2 h-[540px] w-[1040px] -translate-x-1/2 rounded-full opacity-35 blur-[110px]"
          style={{
            background:
              "radial-gradient(circle at 30% 40%, #818CF8 0%, #C084FC 45%, #22D3EE 90%)",
          }}
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 text-center">
          <Badge variant="gradient" className="shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
            AI SEO Employee • Built for Organic Growth
          </Badge>

          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight text-slate-950 sm:text-6xl sm:leading-[1.06]">
            Research, write, QA, and rank with{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 bg-clip-text text-transparent">
              verified SEO intelligence
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Seofonic combines live technical crawling, Google Ads keyword demand, 30-day
            strategy, an 85/100 independent QA gate, WordPress publishing, and Search
            Console analytics in one supervised workspace.
          </p>

          <LandingAuditHero />

          {/* Multi-Layered Visual Stage */}
          <HeroProductStage />
        </div>
      </section>

      {/* Integrations Trust Strip */}
      <section className="border-b border-slate-100 bg-slate-50/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-4 py-6 text-xs font-semibold text-slate-500 sm:px-6">
          <span>Google Ads KeywordPlanIdeaService</span>
          <span>Google Search Console</span>
          <span>WordPress REST API</span>
          <span>Yoast &amp; Rank Math Meta</span>
          <span>GA4 Attribution</span>
        </div>
      </section>

      {/* Bento Capabilities Grid with Custom SVG Illustrations */}
      <section id="capabilities" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge variant="gradient">Core Platform</Badge>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Every SEO workflow connected end-to-end
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Deterministic crawling and verified demand data paired with independent
            editorial QA.
          </p>
        </div>

        <CapabilitiesBento />
      </section>

      {/* Interactive Workspace Canvas */}
      <section id="workspace" className="border-y border-slate-200/80 bg-gradient-to-b from-slate-50 to-white py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 text-center">
          <div className="max-w-2xl mx-auto mb-10">
            <Badge variant="gradient">Interactive Preview</Badge>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Explore the 11-module workspace
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Switch between Site Audit, Keyword Research, Article QA, and Search Console
              views.
            </p>
          </div>
          <WorkspaceCanvas />
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="bg-slate-50/70 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-10">
            <Badge variant="gradient">Transparent Pricing</Badge>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
              Predictable plans for growing teams
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Start free with a live site audit and one trial article.
            </p>
          </div>
          <PricingSection />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-slate-950 mb-8">
          Frequently asked questions
        </h2>
        <LandingFaq />
      </section>

      {/* Vibrant Gradient Conversion Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 px-6 py-14 text-center text-white sm:px-12 sm:py-20 shadow-2xl">
          <div
            className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, #22D3EE 0%, transparent 70%)" }}
          />
          <h2 className="relative text-3xl font-extrabold tracking-tight sm:text-4xl">
            Put your organic search on supervised autopilot
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm text-indigo-100/80">
            Run a live SSRF-safe website audit, score real keyword opportunities, and
            review 85/100 QA-verified articles in minutes.
          </p>
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-slate-950 shadow-lg hover:bg-indigo-50 transition"
            >
              Launch Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#pricing"
              className="rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition"
            >
              Compare Plans
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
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
            <a href="#capabilities" className="block hover:text-indigo-600">Capabilities</a>
            <a href="#workspace" className="block hover:text-indigo-600">Interactive Preview</a>
            <Link href="/app" className="block hover:text-indigo-600">Live Workspace</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Workflows</p>
            <Link href="/app" className="block hover:text-indigo-600">Site Audit</Link>
            <Link href="/app" className="block hover:text-indigo-600">Keyword Scoring</Link>
            <Link href="/app" className="block hover:text-indigo-600">85/100 QA Gate</Link>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Pricing &amp; FAQ</p>
            <a href="#pricing" className="block hover:text-indigo-600">Plans</a>
            <a href="#faq" className="block hover:text-indigo-600">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
