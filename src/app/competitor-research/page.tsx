import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { FeaturePage } from "@/components/site/FeaturePage";
import { MockPanel } from "@/components/site/Mocks";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title =
  "Competitor research: find the questions you leave open | Seofonic";
const description =
  "Compare your page with the pages that appear for the same search, and find the topics customers want covered.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.competitorResearch },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.competitorResearch,
  },
};

export default function CompetitorResearchPage() {
  return (
    <FeaturePage
      content={{
        label: "Competitor research",
        title: "See what competitors answer that you don’t.",
        sub: "Compare pages and find the topics customers want covered.",
        primary: {
          label: "Try competitor research",
          href: `${routes.workspace}?view=competitors`,
        },
        secondary: { label: "Check my website, free", href: routes.audit },
        visual: (
          <MockPanel
            title="family rooms near the station"
            meta="3 pages compared"
            rows={[
              {
                main: "Hotel next door: beds, occupancy and cot price",
                meta: "Rival",
                dot: "ok",
              },
              {
                main: "Travel guide: station exits and walking times",
                meta: "Guide",
                dot: "ok",
              },
              {
                main: "Your room page: photos, no sleeping arrangements",
                meta: "Gap",
                dot: "high",
              },
            ]}
            footer={
              <>
                <span className="ui__tile-label">Suggested first edit</span>
                <p>Confirm bed sizes and maximum occupancy with reception.</p>
              </>
            }
            actions={["Add to plan", "Open comparison"]}
          />
        ),
        approach: {
          title: "We look for what customers need, not what to copy.",
          lead: "A topic on another site is a reason to look at your own page. Seofonic points out the gap and leaves the answer to what your business can confirm.",
          rows: [
            [
              "List every keyword a competitor ranks for.",
              "Shows the questions their page answers and yours doesn’t.",
            ],
            [
              "Put every site in one list.",
              "Separates businesses you compete with for sales from guides that compete for clicks.",
            ],
            [
              "Leave you to rewrite their content.",
              "Asks for the details only your business can confirm.",
            ],
            [
              "Hand you a spreadsheet.",
              "Lets you save each gap as a keyword, so it goes into your 30-day plan.",
            ],
          ],
        },
        features: {
          title: "Everything you need to compare pages.",
          items: [
            {
              name: "Page comparison.",
              body: "Put your page next to the pages that appear for the same search and see what each one covers.",
            },
            {
              name: "Topic gaps.",
              body: "A list of the questions other pages answer that yours leaves open.",
            },
            {
              name: "Rival or guide.",
              body: "See whether a page competes for the sale or only for the click, because each needs a different response.",
            },
            {
              name: "Into your plan.",
              body: "Save any gap as a keyword and it joins your 30-day content plan, where you can brief and draft the page.",
            },
          ],
        },
        example: {
          title: "Two kinds of competitor for one search.",
          lead: "A family hotel looks at “family rooms near the station”. The hotel is a made-up example.",
          cards: [
            {
              tag: "The hotel next door",
              tone: "buy",
              query: "Competes for the booking",
              body: "It lists beds, occupancy and the price of a cot, so a family can decide without calling.",
              facts: [
                ["Response", "Add the same facts for your rooms"],
                ["Who confirms", "Reception"],
              ],
            },
            {
              tag: "The travel guide",
              tone: "learn",
              query: "Competes for the click",
              body: "It explains station exits and walking times. That helps a family, but it can’t take a booking.",
              facts: [
                ["Response", "Add walking directions near the booking button"],
                ["Copy its text?", "No"],
              ],
            },
          ],
        },
        also: [
          "Compare up to five competitors in the trial",
          "Any gap saved as a keyword for your 30-day plan",
          "Works with keyword research to pick the search first",
        ],
        faq: {
          title: "About competitor research.",
          items: faqs.competitorResearch,
        },
        cta: {
          title: "Find the questions your pages leave open.",
          lead: "Open the sample comparison in the workspace, then compare your own page with the ones customers see first.",
          note: {
            title: "Why we don’t copy",
            body: "Another site covering a topic is a reason to look at your own page. The useful answer is the one only your business can confirm.",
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
            name: "Content review",
            line: "Every draft is scored out of 100 and needs 85 to be ready.",
            href: routes.contentReview,
          },
          {
            step: "Write",
            name: "SEO planning",
            line: "Every finding becomes a task with an owner, a date and a status.",
            href: routes.seoPlanning,
          },
        ],
      }}
    />
  );
}
