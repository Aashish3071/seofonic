import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { AudiencePage } from "@/components/site/AudiencePage";
import { audienceExample } from "@/components/site/audienceExamples";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title =
  "SEO for marketing teams: briefs, reviews and approvals | Seofonic";
const description =
  "Give every writer a brief built from a real customer question, review each draft and see who signed it off.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.marketingTeams },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.marketingTeams,
  },
};

export default function MarketingTeamsPage() {
  return (
    <AudiencePage
      content={{
        label: "Marketing teams",
        title: "Give every writer a brief built from a real customer question.",
        sub: "Seofonic turns the questions sales and support hear into briefs, reviews each draft and shows who signed it off.",
        ...audienceExample("marketing-teams"),
        pains: [
          [
            "Briefs name a topic, not a question.",
            "Writers guess what the reader needs, and the draft goes round several times.",
          ],
          [
            "Drafts come back without sources.",
            "Editors spend their time checking claims instead of improving the page.",
          ],
          [
            "Nobody is sure who approved what.",
            "Sign-off lives in email threads, so the same questions come up again later.",
          ],
        ],
        help: [
          {
            line: "See which pages leave a buyer’s question unanswered.",
            href: routes.websiteAudit,
            tool: "Website audit",
          },
          {
            line: "Choose the question that matters most to sales.",
            href: routes.competitorResearch,
            tool: "Competitor research",
          },
          {
            line: "Brief the writer, then review the draft before an editor sees it.",
            href: routes.contentReview,
            tool: "Content review",
          },
          {
            line: "Compare enquiries from the page before and after it changed.",
            href: routes.searchPerformance,
            tool: "Search performance",
            soon: true,
          },
        ],
        plan: {
          key: "growth",
          why: "Growth covers new articles and refreshes of older pages, with competitor comparisons and a weekly report.",
        },
        faq: {
          title: "About Seofonic for marketing teams.",
          items: faqs.marketingTeams,
        },
        cta: {
          title: "Brief your next article from a real question.",
          lead: "Try the whole workspace free for 7 days, or start with a free check of one page.",
          note: {
            title: "Sign-off stays with your team",
            body: "A draft can score 85 and still need a person to check the facts. Seofonic shows who approved each page.",
          },
        },
      }}
    />
  );
}
