import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { FeaturePage } from "@/components/site/FeaturePage";
import { MockPanel } from "@/components/site/Mocks";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title = "Search performance: see which changes worked | Seofonic";
const description =
  "Clicks and searches for every page you changed, compared over equal periods. Coming soon with Google Search Console.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.searchPerformance },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.searchPerformance,
  },
};

export default function SearchPerformancePage() {
  return (
    <FeaturePage
      content={{
        label: "Search performance",
        title: "See which changes brought more customers.",
        sub: "Clicks and searches for every page you changed. Coming soon.",
        primary: {
          label: "Explore the sample report",
          href: `${routes.workspace}?view=analytics`,
        },
        secondary: { label: "Check my website, free", href: routes.audit },
        visual: (
          <MockPanel
            title="Pages you changed"
            meta="28 days before and after"
            rows={[
              {
                main: "Birthday cakes · price list added",
                meta: "Waiting for data",
                dot: "none",
              },
              {
                main: "Wedding cakes · new page title",
                meta: "Waiting for data",
                dot: "none",
              },
              {
                main: "Delivery · areas and cut-off times",
                meta: "Waiting for data",
                dot: "none",
              },
            ]}
            footer={
              <div className="ghost-chart">
                <svg
                  viewBox="0 0 300 80"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M0 60 C40 58 60 50 90 52 S150 40 180 36 S240 22 300 18" />
                </svg>
                <span className="tag tag--soon">Coming soon</span>
              </div>
            }
            caption="Layout preview. Live numbers need Google Search Console."
          />
        ),
        approach: {
          title: "We connect a change to what happened after it.",
          lead: "Search numbers rise and fall for many reasons. Seofonic compares equal periods around the date you changed a page.",
          rows: [
            [
              "Show one traffic graph for the whole site.",
              "Reports on the pages you changed, around the date you changed them.",
            ],
            [
              "Compare this week with last week.",
              "Compares equal periods with the same country, device and search type.",
            ],
            [
              "Mix searches for your name with everything else.",
              "Keeps searches for your business name apart from searches for your service.",
            ],
            [
              "Stop at clicks.",
              "Reminds you to check enquiries and sales, not just visits.",
            ],
          ],
        },
        features: {
          title: "What the reports will show.",
          items: [
            {
              name: "Page reports.",
              soon: true,
              body: "Clicks, impressions and click rate for each page you changed.",
              note: "Needs Google Search Console, which is coming soon.",
            },
            {
              name: "Before and after.",
              soon: true,
              body: "Equal periods either side of the date a change went live.",
            },
            {
              name: "Seen but not chosen.",
              soon: true,
              body: "Searches where your page shows up often but few people click it.",
            },
            {
              name: "Sample report.",
              body: "Explore the layout with sample figures in the 7-day trial today.",
            },
          ],
        },
        example: {
          title: "Seen often, chosen rarely.",
          lead: "A cake designer’s gallery shows up for “birthday cake prices”. The business is a made-up example.",
          cards: [
            {
              tag: "Before",
              tone: "plain",
              query: "A gallery with no prices",
              body: "The page appears for price searches but shows no prices, so few people click and fewer ask for a quote.",
              facts: [
                ["Search", "birthday cake prices"],
                ["Problem", "Few clicks"],
              ],
            },
            {
              tag: "After",
              tone: "good",
              query: "A link to the order page with prices",
              body: "Link the gallery to the page that lists prices, then compare quote requests as well as clicks over equal periods.",
              facts: [
                ["Measure", "Clicks and quote requests"],
                ["Compare", "Equal periods"],
              ],
            },
          ],
        },
        also: [
          "A sample report to explore in the trial",
          "Brand and discovery searches kept apart",
          "Room for reporting delays before you compare",
        ],
        faq: {
          title: "About search performance.",
          items: faqs.searchPerformance,
        },
        cta: {
          title: "See what your changes did.",
          lead: "Look through the sample report now, and connect Search Console once it’s ready.",
          note: {
            title: "Coming soon",
            body: "Live numbers need Google Search Console, which is coming soon. The sample report shows the layout with example figures.",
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
