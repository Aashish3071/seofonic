import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { AudiencePage } from "@/components/site/AudiencePage";
import { audienceExample } from "@/components/site/audienceExamples";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "SEO for small businesses: turn visits into enquiries | Seofonic";
const description =
  "Find out why your service pages get visits but few enquiries, and get the fix drafted for you to approve.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.smallBusinesses },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.smallBusinesses,
  },
};

export default function SmallBusinessPage() {
  return (
    <AudiencePage
      content={{
        label: "Small businesses",
        title: "Your customers are searching. Your website should answer them.",
        sub: "Seofonic shows you why your service pages get visits but few enquiries, and drafts the fix.",
        ...audienceExample("small-business"),
        pains: [
          [
            "People visit but don’t get in touch.",
            "The page gets found, but it doesn’t answer the question that makes someone call, like the price, the area you cover or when you’re open.",
          ],
          [
            "A directory shows up above your own site.",
            "Customers see a listing with old details before they ever reach your website.",
          ],
          [
            "You don’t have time to learn SEO.",
            "You need to know what to change this week, in plain words, without a course.",
          ],
        ],
        help: [
          {
            line: "Find what’s missing from the pages that should bring enquiries.",
            href: routes.websiteAudit,
            tool: "Website audit",
          },
          {
            line: "Pick the searches from people ready to book, not just browse.",
            href: routes.keywordResearch,
            tool: "Keyword research",
          },
          {
            line: "Get the fix drafted in plain words, ready for you to approve.",
            href: routes.contentReview,
            tool: "Content review",
          },
          {
            line: "See whether more visits turned into calls and bookings.",
            href: routes.searchPerformance,
            tool: "Search performance",
            soon: true,
          },
        ],
        plan: {
          key: "starter",
          why: "One website and a short weekly list is enough for most owners. You can move up once you’re writing more.",
        },
        faq: {
          title: "About Seofonic for small businesses.",
          items: faqs.smallBusinesses,
        },
        cta: {
          title: "Start with the page that should bring the most calls.",
          lead: "Check it free, then try the whole workspace for 7 days.",
          note: {
            title: "No developer needed",
            body: "Most fixes are words you change in your own site editor. Seofonic drafts them, and you decide what goes live.",
          },
        },
      }}
    />
  );
}
