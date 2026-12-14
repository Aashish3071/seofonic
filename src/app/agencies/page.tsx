import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { AudiencePage } from "@/components/site/AudiencePage";
import { audienceExample } from "@/components/site/audienceExamples";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "SEO for agencies: changes with evidence, per client | Seofonic";
const description =
  "Keep the evidence, the proposed edit and the client’s approval together for every page you change.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.agencies },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.agencies,
  },
};

export default function AgenciesPage() {
  return (
    <AudiencePage
      content={{
        label: "Agencies",
        title: "Show every client what you changed and why.",
        sub: "Seofonic keeps the evidence, the proposed edit and the client’s approval together for each page.",
        ...audienceExample("agencies"),
        pains: [
          [
            "Clients ask why a change matters.",
            "You need the page, what you saw and the reason in one place, not spread across a deck.",
          ],
          [
            "Approvals get lost in email.",
            "A change waits for weeks because nobody knows who has to say yes.",
          ],
          [
            "Reports show traffic, not the work.",
            "Clients see a graph but not which change you made or whether it helped.",
          ],
        ],
        help: [
          {
            line: "Record the issue with the page address and what the audit saw.",
            href: routes.websiteAudit,
            tool: "Website audit",
          },
          {
            line: "Agree on the change with the client before anyone edits.",
            href: routes.seoPlanning,
            tool: "SEO planning",
          },
          {
            line: "Draft the change and review it before it goes to the client.",
            href: routes.contentReview,
            tool: "Content review",
          },
          {
            line: "Report on the result over equal periods.",
            href: routes.searchPerformance,
            tool: "Search performance",
            soon: true,
          },
        ],
        plan: {
          key: "agency",
          why: "Agency adds client websites, approval queues and reports with team roles. It’s in early access, so the trial covers one website for now.",
        },
        faq: { title: "About Seofonic for agencies.", items: faqs.agencies },
        cta: {
          title: "Give your next client a reason for every change.",
          lead: "Run a free audit on a client’s public page, or try the workspace for 7 days.",
          note: {
            title: "Client workspaces are coming",
            body: "Separate workspaces and approval queues for each client are planned for the Agency plan, now in early access.",
          },
        },
      }}
    />
  );
}
