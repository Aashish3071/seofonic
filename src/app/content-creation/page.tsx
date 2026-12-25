import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { FeaturePage } from "@/components/site/FeaturePage";
import { MockPanel } from "@/components/site/Mocks";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "Content review: drafts scored out of 100 | Seofonic";
const description =
  "Check a draft for unanswered questions and claims that need a source. Every draft is scored out of 100 and needs 85 to be ready.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.contentReview },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.contentReview,
  },
};

export default function ContentReviewPage() {
  return (
    <FeaturePage
      content={{
        label: "Content review",
        title: "Publish pages that answer the customer’s real question.",
        sub: "Every draft is scored out of 100 and needs 85 to be ready.",
        primary: {
          label: "Try content review",
          href: `${routes.workspace}?view=content`,
        },
        secondary: { label: "Check my website, free", href: routes.audit },
        visual: (
          <MockPanel
            summary={{
              score: 78,
              heading: "Office lunch delivery · draft 2",
              detail: "Needs 85 to be ready · 1 blocking issue",
            }}
            rows={[
              { main: "Relevance to the search", meta: "Measured" },
              { main: "Readability", meta: "Measured" },
              { main: "On-page SEO", meta: "Measured" },
              { main: "Evidence, intent and originality", meta: "A person checks" },
            ]}
            footer={
              <>
                <span className="ui__tile-label">Blocking</span>
                <p>
                  “Flexible delivery” has no source. Attach the current order
                  policy.
                </p>
              </>
            }
            actions={["Run review again", "Assign a reviewer"]}
          />
        ),
        approach: {
          title: "We check what a customer needs, not just keywords.",
          lead: "A draft can use every keyword and still leave a buyer with questions. Seofonic reviews both, and a person signs it off.",
          rows: [
            [
              "Score drafts mostly on keywords.",
              "Scores only what it can measure, and has a person check evidence, intent and originality.",
            ],
            [
              "Pass a draft that makes claims with no source.",
              "Blocks a draft with no attached sources, whatever its score.",
            ],
            [
              "Let a thin draft through on a high score.",
              "Blocks any draft under 300 words.",
            ],
            [
              "Treat the score as the final word.",
              "Leaves fact checks and sign-off to a person on your team.",
            ],
          ],
        },
        features: {
          title: "Everything you need to review a draft.",
          items: [
            {
              name: "A score from what’s measured.",
              body: "Relevance to the search, readability and on-page SEO are measured. Evidence, search intent and originality are checked by a person until Seofonic can measure them.",
            },
            {
              name: "Ready at 85.",
              body: "A draft is marked ready at 85 or more, with no blocking issues.",
            },
            {
              name: "Blocking issues.",
              body: "Missing sources or a draft under 300 words stops approval until it’s fixed.",
            },
            {
              name: "Sources beside claims.",
              body: "Attach the documents a claim comes from, so a reviewer can open them and check.",
            },
            {
              name: "Publish to your website.",
              body: "Send an approved draft straight to WordPress, Webflow, Shopify or Ghost, or to any other site by webhook, directly or through Zapier or Make.",
              note: "Rather post it yourself? Paste the address, and Seofonic opens the page to confirm it’s live.",
            },
          ],
        },
        example: {
          title: "“Flexible delivery” isn’t an answer.",
          lead: "A catering page for office lunches, before and after review. The caterer is a made-up example.",
          cards: [
            {
              tag: "Before",
              tone: "plain",
              query: "“We offer flexible delivery.”",
              body: "Someone ordering lunch for 30 still doesn’t know the delivery area, the order deadline or the minimum spend.",
              facts: [
                ["Review", "Not ready"],
                ["Why", "Questions left open"],
              ],
            },
            {
              tag: "After",
              tone: "good",
              query: "Area, deadline and minimum beside the menu",
              body: "The kitchen confirms each detail against the current order policy, and the page lists them next to the menu.",
              facts: [
                ["Checked by", "The kitchen"],
                ["Review", "Ready for sign-off"],
              ],
            },
          ],
        },
        also: [
          "The review run again after every edit",
          "The exact issue that blocks approval",
          "A reviewer named for facts and claims",
        ],
        faq: { title: "About content review.", items: faqs.contentReview },
        cta: {
          title: "Get your next draft to 85.",
          lead: "Run a draft through the six-part review and see exactly what stands between it and sign-off.",
          note: {
            title: "What the score can’t do",
            body: "It screens a draft. A reviewer still opens the sources, checks the claims and approves the text.",
          },
        },
        related: [
          {
            step: "Choose",
            name: "Keyword research",
            line: "Score searches by what they’re worth to you.",
            href: routes.keywordResearch,
          },
          {
            step: "Write",
            name: "SEO planning",
            line: "Every finding becomes a task with an owner, a date and a status.",
            href: routes.seoPlanning,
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
