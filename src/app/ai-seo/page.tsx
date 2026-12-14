import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { FeaturePage } from "@/components/site/FeaturePage";
import { MockPanel } from "@/components/site/Mocks";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "AI SEO: see who AI answers recommend | Seofonic";
const description =
  "See which businesses and sources an AI answer uses, whether it links to your site, and what to change on your pages.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.aiSeo },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.aiSeo,
  },
};

export default function AiSeoPage() {
  return (
    <FeaturePage
      content={{
        label: "AI SEO",
        title: "AI answers are recommending someone. Make sure it’s you.",
        sub: "See which businesses and sources an AI answer uses, and what to change.",
        primary: {
          label: "Review an AI answer",
          href: `${routes.workspace}?view=answers`,
        },
        secondary: { label: "Check my website, free", href: routes.audit },
        visual: (
          <MockPanel
            title="Five questions a new guest might ask"
            meta="Larch House Hotel"
            summary={{
              heading: "4 of 5 answers usable",
              detail: "Named in 50% of answers · linked in 25%",
            }}
            rows={[
              {
                main: "Hotel named in the answer",
                meta: "2 of 4",
                dot: "ok",
              },
              {
                main: "Hotel’s own site linked",
                meta: "1 of 4",
                dot: "med",
              },
              {
                main: "One search failed and was left out",
                meta: "Excluded",
                dot: "none",
              },
            ]}
            footer={
              <>
                <span className="ui__tile-label">Next check</span>
                <p>
                  Compare the booking directory’s room details with the hotel’s
                  own booking page.
                </p>
              </>
            }
            caption="Illustrative scan with sample data."
          />
        ),
        approach: {
          title: "Being named and being linked are two different results.",
          lead: "An AI answer can mention your business and still send the reader to a directory. Seofonic counts the two separately.",
          rows: [
            [
              "Count any mention of your name as a win.",
              "Counts mentions and links to your own site as two separate numbers.",
            ],
            [
              "Test with questions that already include your brand.",
              "Uses the questions a new customer would ask, without your name in them.",
            ],
            [
              "Show a visibility score on its own.",
              "Keeps the original answers, so you can read what was said.",
            ],
            [
              "Stop at whether you appeared.",
              "Shows which sources the answer relied on and what to check there.",
            ],
          ],
        },
        features: {
          title: "What you can check in an AI answer.",
          items: [
            {
              name: "Answer review.",
              body: "Paste an answer and its links from any AI assistant. Seofonic checks whether it names you and which sites it cites.",
            },
            {
              name: "Discovery questions.",
              body: "Build a set of questions a new customer would ask, worded without your business name.",
            },
            {
              name: "Mentions and citations.",
              body: "See how often answers name you, and separately, how often they link to your own website.",
            },
            {
              name: "Source trail.",
              body: "See which pages an answer leaned on, so you know where outdated details need correcting.",
            },
            {
              name: "Monitoring pilot.",
              body: "Runs up to five questions through OpenAI web search and keeps up to ten scans in your private workspace.",
              note: "Live scans need operator access while the pilot runs.",
            },
          ],
        },
        example: {
          title: "Named in the answer, linked to someone else.",
          lead: "A swimming school checks one question a parent might ask. The school is a made-up example.",
          cards: [
            {
              tag: "What the answer did",
              tone: "plain",
              query: "“Which swimming schools take beginners aged four?”",
              body: "The answer names the school but links to a community directory, and the directory doesn’t say whether four-year-olds can join.",
              facts: [
                ["Named", "Yes"],
                ["Own site linked", "No"],
              ],
            },
            {
              tag: "What to change",
              tone: "good",
              query: "Put the age rules next to the class times",
              body: "Confirm the rules with the instructor, add them beside the class times, and ask the directory to update its listing. Then ask the same question again.",
              facts: [
                ["Who confirms", "The instructor"],
                ["Re-check", "Same question, same wording"],
              ],
            },
          ],
        },
        also: [
          "The question, answer and date saved together",
          "The same wording kept across repeat checks",
          "Findings turned into tasks in SEO planning",
        ],
        faq: { title: "About AI SEO.", items: faqs.aiSeo },
        cta: {
          title: "Find out what AI answers say about you.",
          lead: "Paste an answer into the workspace during the free trial and see who it names and links.",
          note: {
            title: "About the monitoring pilot",
            body: "Live scans run with operator access while we test them. The answer review works for everyone in the trial.",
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
            step: "Choose",
            name: "Competitor research",
            line: "See what competitors answer that you don’t.",
            href: routes.competitorResearch,
          },
          {
            step: "Write",
            name: "Content review",
            line: "Every draft is scored out of 100 and needs 85 to be ready.",
            href: routes.contentReview,
          },
        ],
      }}
    />
  );
}
