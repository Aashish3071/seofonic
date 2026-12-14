import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero, CtaBand } from "@/components/site/PageHero";
import { routes } from "@/components/site/routes";

const title =
  "The Seofonic platform: check, choose, write and measure | Seofonic";
const description =
  "Seven SEO and AI search tools in one workspace, grouped by the four steps of the work. Start with a free audit.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/products" },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: "/products",
  },
};

type Tool = {
  name: string;
  line: string;
  href: string;
  tag: string;
  soon?: boolean;
};

const steps: { name: string; heading: string; lead: string; tools: Tool[] }[] =
  [
    {
      name: "Check",
      heading: "Find out where you stand.",
      lead: "See what search engines and AI answers make of your pages today.",
      tools: [
        {
          name: "Website audit",
          line: "A free check of 10 things, scored out of 100, with the fix for every issue.",
          href: routes.websiteAudit,
          tag: "Free",
        },
        {
          name: "AI SEO",
          line: "See which businesses and sources an AI answer uses, and whether it links to you.",
          href: routes.aiSeo,
          tag: "In the trial",
        },
      ],
    },
    {
      name: "Choose",
      heading: "Pick the work worth doing.",
      lead: "Decide which searches and questions deserve a page before anyone writes.",
      tools: [
        {
          name: "Keyword research",
          line: "Score each search by what it’s worth to your business, not just how popular it is.",
          href: routes.keywordResearch,
          tag: "In the trial",
        },
        {
          name: "Competitor research",
          line: "Compare pages and find the questions customers want answered.",
          href: routes.competitorResearch,
          tag: "Sample project",
        },
      ],
    },
    {
      name: "Write",
      heading: "Make the change and get it approved.",
      lead: "Draft the fix, review it and give every task an owner.",
      tools: [
        {
          name: "Content review",
          line: "Every draft is scored out of 100 and needs 85 to be ready.",
          href: routes.contentReview,
          tag: "Sample project",
        },
        {
          name: "SEO planning",
          line: "Every finding becomes a task with an owner, a date and a status.",
          href: routes.seoPlanning,
          tag: "Sample project",
        },
      ],
    },
    {
      name: "Measure",
      heading: "See what the change did.",
      lead: "Compare equal periods around the date a page changed.",
      tools: [
        {
          name: "Search performance",
          line: "Clicks and searches for every page you changed.",
          href: routes.searchPerformance,
          tag: "Coming soon",
          soon: true,
        },
      ],
    },
  ];

export default function PlatformPage() {
  return (
    <SiteShell>
      <PageHero
        label="Platform"
        title="Check, choose, write and measure in one workspace."
        actions={[
          { label: "Check my website", href: routes.audit },
          { label: "Try the workspace", href: routes.workspace },
        ]}
      >
        Seven tools, grouped by the four steps of the work. Start with a free
        audit, or try them all free for 7 days.
      </PageHero>
      {steps.map((step, i) => (
        <section
          className={`section${i % 2 ? " section--alt" : ""}`}
          aria-labelledby={`step-${i + 1}`}
          key={step.name}
        >
          <div className="container split" style={{ alignItems: "start" }}>
            <div>
              <p className="label">
                Step {i + 1} · {step.name}
              </p>
              <h2 id={`step-${i + 1}`}>{step.heading}</h2>
              <p className="lead" style={{ marginTop: "var(--space-5)" }}>
                {step.lead}
              </p>
            </div>
            <div className="tool-list">
              {step.tools.map((tool) => (
                <Link
                  className="tool-list__item"
                  href={tool.href}
                  key={tool.href}
                >
                  <span className={`tag${tool.soon ? " tag--soon" : ""}`}>
                    {tool.tag}
                  </span>
                  <strong>{tool.name}</strong>
                  <span>{tool.line}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ))}
      <CtaBand
        title="Start with one page."
        lead="Check it free, then try every tool for 7 days."
        actions={[
          { label: "Check my website", href: routes.audit },
          { label: "Try the workspace", href: routes.workspace },
        ]}
        note={{
          title: "What “sample project” means",
          body: "Some tools open with a made-up business in the trial, so you can see how the work is laid out before using your own site.",
        }}
      />
    </SiteShell>
  );
}
