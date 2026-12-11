import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingAuditHero } from "@/components/LandingAuditHero";
import {
  LandingFaq,
  PricingSection,
  WorkspaceCanvas,
} from "@/components/SeofonicShowcase";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-[#0D1117]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="Seofonic Home">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-[#4B5563] md:flex">
            <a href="#workspace" className="hover:text-[#0D1117] transition">
              Product
            </a>
            <a href="#workflow" className="hover:text-[#0D1117] transition">
              How it works
            </a>
            <a href="#pricing" className="hover:text-[#0D1117] transition">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#0D1117] transition">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="text-sm font-medium text-[#4B5563] hover:text-[#0D1117] px-3 py-2"
            >
              Sign in
            </Link>
            <Link
              href="/app"
              className="rounded-lg bg-[#0D1117] px-4 py-2 text-sm font-medium text-white hover:bg-[#1F2937] transition"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-b from-[#F7F7FB] to-white pt-16 pb-20 sm:pt-24 sm:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-[-0.035em] text-[#0D1117] sm:text-[56px] sm:leading-[1.08]">
            Your AI SEO team in one supervised workspace.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#4B5563] sm:text-lg">
            Audit your website, research verified keywords, draft QA-checked articles,
            publish to WordPress, and track Search Console growth without agency retainers.
          </p>

          <LandingAuditHero />

          <div id="workspace" className="mt-16">
            <WorkspaceCanvas />
          </div>
        </div>
      </section>

      {/* Clean Asymmetric Value Section */}
      <section id="workflow" className="border-t border-[#E5E7EB] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#0D1117]">
                Built for real organic growth, not generic AI drafts.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B5563]">
                Most AI writers guess keywords and invent claims. Seofonic connects
                directly to your site, Google Ads data, and Search Console so every
                decision is backed by evidence.
              </p>
              <Link
                href="/app"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B46F6] hover:underline"
              >
                Explore the live workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#E5E7EB] border-t border-[#E5E7EB]">
              <div className="py-5">
                <h3 className="text-base font-semibold text-[#0D1117]">
                  Verified keyword demand and intent
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                  Pulls monthly search volume from Google Ads KeywordPlanIdeaService and
                  scores opportunities across relevance, intent, and content gaps.
                </p>
              </div>
              <div className="py-5">
                <h3 className="text-base font-semibold text-[#0D1117]">
                  Mandatory 85/100 QA gate before publishing
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                  Every draft is checked for factual sources, intent alignment, originality,
                  and on-page SEO. Unsourced claims are blocked automatically.
                </p>
              </div>
              <div className="py-5">
                <h3 className="text-base font-semibold text-[#0D1117]">
                  Safe WordPress publishing with rollback
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
                  Supervised mode keeps you in control. Approved posts ship with
                  idempotency keys, pre-write snapshots, and Search Console monitoring.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-t border-[#E5E7EB] bg-[#F7F7FB] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#0D1117]">
              Simple, predictable pricing
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">
              Start free with a live site audit and one trial article.
            </p>
          </div>
          <PricingSection />
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-2xl font-bold tracking-[-0.02em] text-[#0D1117] mb-8">
          Frequently asked questions
        </h2>
        <LandingFaq />
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 text-xs text-[#6B7280] sm:flex-row sm:px-6">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-6">
            <Link href="/app" className="hover:text-[#0D1117]">Workspace</Link>
            <a href="#pricing" className="hover:text-[#0D1117]">Pricing</a>
            <a href="#faq" className="hover:text-[#0D1117]">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
