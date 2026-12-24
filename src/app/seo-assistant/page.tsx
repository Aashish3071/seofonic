import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { FeaturePage } from "@/components/site/FeaturePage";
import { MockPanel } from "@/components/site/Mocks";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "SEO planning: know what to work on this week | Seofonic";
const description =
  "Turn findings into a short list of tasks. Every task has an owner, a date, a status and a way to check the result.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.seoPlanning },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.seoPlanning,
  },
};

export default function SeoPlanningPage() {
  return (
    <FeaturePage
      content={{
        label: "SEO planning",
        title: "Know exactly what to work on this week.",
        sub: "Every finding becomes a task with an owner, a date and a status.",
        primary: {
          label: "Try SEO planning",
          href: `${routes.workspace}?view=tasks`,
        },
        secondary: { label: "Check my website, free", href: routes.audit },
        visual: (
          <MockPanel
            title="This week"
            meta="Reed Cycles"
            rows={[
              {
                main: "Fix the title on the e-bike repairs page",
                meta: "Waiting for you",
                status: "review",
              },
              {
                main: "Add Saturday hours to the contact page",
                meta: "Done",
                status: "done",
              },
              {
                main: "Link three setup articles to the install guide",
                meta: "To do",
                status: "todo",
              },
              {
                main: "Check the brakes page after the redesign",
                meta: "To do",
                status: "todo",
              },
            ]}
            footer={
              <>
                <span className="ui__tile-label">Waiting for approval</span>
                <p>
                  “E-bike brake and tyre repairs in Leeds | Reed Cycles”. Owner:
                  Sam. Check it again once it’s live.
                </p>
              </>
            }
            actions={["Approve", "Ask for changes"]}
          />
        ),
        approach: {
          title: "We turn findings into decisions, not a longer list.",
          lead: "A report with fifty issues is hard to act on. Seofonic turns each finding into a task that says what to change, who checks it and how you’ll know it worked.",
          rows: [
            [
              "Export every issue they found.",
              "Gives each task the page, the evidence and the suggested change.",
            ],
            [
              "Leave ownership to you.",
              "Gives every task an owner, a date and a status.",
            ],
            [
              "Change pages without asking.",
              "Waits for your approval, and leaves the page edits to your team.",
            ],
            [
              "Stop once the change is made.",
              "Says how to check the result once the page is live.",
            ],
          ],
        },
        features: {
          title: "Everything you need to plan the work.",
          items: [
            {
              name: "Tasks from findings.",
              body: "A finding from the audit, keyword research, competitor research or content review becomes a task with its evidence attached.",
            },
            {
              name: "Owner, date and status.",
              body: "See who is doing what, and what’s waiting for your approval.",
            },
            {
              name: "Approval requests.",
              body: "Send a proposed change with the evidence, the effort and who should check the facts.",
            },
            {
              name: "A way to check the result.",
              body: "Every task says what to look at once the change is live.",
            },
          ],
        },
        example: {
          title: "What belongs in an approval request.",
          lead: "A software company’s help centre, from finding to task. The company is a made-up example.",
          cards: [
            {
              tag: "The finding",
              tone: "plain",
              query: "Setup articles don’t link to the guide",
              body: "Three support articles describe setup, but none links to the installation guide.",
              facts: [
                ["Pages", "Three support articles"],
                ["Effort", "One short review"],
              ],
            },
            {
              tag: "The task",
              tone: "good",
              query: "Link to the guide at the first setup step",
              body: "The documentation editor adds the link to all three articles, tests it, then compares guide visits over two equal periods.",
              facts: [
                ["Owner", "Documentation editor"],
                ["Check", "Guide visits and setup tickets"],
              ],
            },
          ],
        },
        also: [
          "Each task linked to the page it changes",
          "A clear view of what’s waiting for you",
          "A 30-day plan to follow in our guide",
        ],
        faq: { title: "About SEO planning.", items: faqs.seoPlanning },
        cta: {
          title: "Start the week with a short list.",
          lead: "Open the sample plan in the workspace and see how findings turn into a week of work.",
          note: {
            title: "Nothing changes without you",
            body: "Seofonic doesn’t edit your pages. Each task says what to change, and your team makes the change.",
          },
        },
        related: [
          {
            step: "Check",
            name: "Website audit",
            line: "A free score out of 100 for any page.",
            href: routes.websiteAudit,
          },
          {
            step: "Write",
            name: "Content review",
            line: "Every draft is scored out of 100 and needs 85 to be ready.",
            href: routes.contentReview,
          },
          {
            step: "Measure",
            name: "Search performance",
            line: "Clicks and searches for every page you changed.",
            href: routes.searchPerformance,
          },
        ],
      }}
    />
  );
}
