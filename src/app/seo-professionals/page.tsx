import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { AudiencePage } from "@/components/site/AudiencePage";
import { audienceExample } from "@/components/site/audienceExamples";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "Seofonic for SEO specialists: scores you can check | Seofonic";
const description =
  "See every score’s parts, the evidence behind each check and which sources AI answers rely on.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.seoSpecialists },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.seoSpecialists,
  },
};

export default function SeoSpecialistsPage() {
  return (
    <AudiencePage
      content={{
        label: "SEO specialists",
        title: "Spend your time on the pages that can still win.",
        sub: "See every score’s parts, the evidence behind each check and which sources AI answers rely on.",
        ...audienceExample("seo-professionals"),
        pains: [
          [
            "Your own pages compete with each other.",
            "You need to see what each group of searchers expects before you merge or change either page.",
          ],
          [
            "Scores you can’t take apart.",
            "A number with no breakdown is hard to explain to a client or a developer.",
          ],
          [
            "AI answers cite a directory, not your site.",
            "You need to know which source the answer used, not just whether the brand appeared.",
          ],
        ],
        help: [
          {
            line: "Audit a page and read the evidence behind every check.",
            href: routes.websiteAudit,
            tool: "Website audit",
          },
          {
            line: "Weigh searches by relevance, intent and feasibility, not volume alone.",
            href: routes.keywordResearch,
            tool: "Keyword research",
          },
          {
            line: "Turn each decision into a task with a way to check the result.",
            href: routes.seoPlanning,
            tool: "SEO planning",
          },
          {
            line: "Compare queries and landing pages over equal periods.",
            href: routes.searchPerformance,
            tool: "Search performance",
            soon: true,
          },
        ],
        plan: {
          key: "growth",
          why: "Growth covers competitor comparisons and content refreshes for one site, with a weekly report.",
        },
        faq: {
          title: "About Seofonic for SEO specialists.",
          items: faqs.seoSpecialists,
        },
        cta: {
          title: "Check a page and read the evidence.",
          lead: "Run the free audit, or try every tool in the workspace for 7 days.",
          note: {
            title: "Where the numbers come from",
            body: "The audit reads the live page. Keyword figures are your own estimates until Keyword Planner is connected, which is coming soon.",
          },
        },
      }}
    />
  );
}
