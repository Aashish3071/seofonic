import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import { FeaturePage } from "@/components/site/FeaturePage";
import { AuditHero } from "@/components/site/AuditHero";
import { routes } from "@/components/site/routes";
import { faqs } from "@/components/site/faqs";

const title =
  "Free website audit: a score out of 100 with the fixes | Seofonic";
const description =
  "Check any public page for free. Seofonic runs 14 checks, gives a score out of 100 and the exact fix for every issue.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.websiteAudit },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.websiteAudit,
  },
};

export default function WebsiteAuditPage() {
  return (
    <FeaturePage
      content={{
        label: "Website audit",
        title:
          "Find what’s stopping search engines from understanding your page.",
        sub: "A free check of 10 things, scored out of 100.",
        primary: { label: "Check a page", href: "#check" },
        secondary: { label: "Try the workspace", href: routes.workspace },
        hero: <AuditHero />,
        approach: {
          title: "Every check comes with the reason and the fix.",
          lead: "A score only helps if you know what to change. Seofonic shows what it saw on the page and writes the fix in plain words.",
          rows: [
            [
              "Give a score with no reason behind it.",
              "Shows the evidence for every check, so you can see why it passed or failed.",
            ],
            [
              "Count a check they couldn’t run as a failure.",
              "Leaves unavailable checks out of the score and tells you which ones.",
            ],
            [
              "Describe problems in technical terms.",
              "Writes each fix in plain words, down to the page title to try.",
            ],
            [
              "Stop at a report.",
              "Turns each fix into a task in the workspace, with an owner and a date.",
            ],
          ],
        },
        features: {
          title: "The 14 checks behind the score.",
          items: [
            {
              name: "Can it be found.",
              body: "A secure connection, a page that loads, no instruction telling search engines to skip it, and a clear canonical address.",
            },
            {
              name: "Title and description.",
              body: "Whether the title and search description are long enough to say what the page offers, and short enough not to be cut off.",
            },
            {
              name: "Page structure.",
              body: "One main heading that names the topic, and a viewport set up for phones.",
            },
            {
              name: "Image descriptions.",
              body: "How many images have a text description, so search engines and screen readers know what they show.",
            },
            {
              name: "Structured data.",
              body: "Whether the page describes your business in a format search engines read directly.",
            },
            {
              name: "Real-visitor speed.",
              body: "How fast the page loads and responds for real Chrome visitors on phones, from Google’s own data. When Google has none for the page, the whole site’s data is used and labelled.",
              note: "If there isn’t enough data, the check is left out of the score.",
            },
            {
              name: "Ready for AI search.",
              body: "Whether robots.txt lets AI search crawlers such as OAI-SearchBot and PerplexityBot read the site, whether the words are in the page before JavaScript runs, whether the business is described as an Organization or LocalBusiness, and whether there is an llms.txt file. No major AI company has confirmed it reads llms.txt, so that check carries little weight.",
            },
          ],
        },
        example: {
          title: "A wedding cake page called “Home”.",
          lead: "One fix from the audit, before and after. The bakery is a made-up example.",
          cards: [
            {
              tag: "Before",
              tone: "plain",
              query: "“Home”",
              body: "A couple searching for wedding cakes in Bristol can’t tell from the result whether the bakery makes them or serves their area.",
              facts: [
                ["Check", "Page title"],
                ["Result", "Needs a fix"],
              ],
            },
            {
              tag: "After",
              tone: "good",
              query: "“Custom wedding cakes in Bristol | Olive Bakery”",
              body: "The result names the service, the place and the business. Publish it in your site editor, then check the same address again.",
              facts: [
                ["Check", "Page title"],
                ["Result", "Passed"],
              ],
            },
          ],
        },
        also: [
          "The evidence behind every result",
          "A fresh check after you publish a fix",
          "Saved reports in the 7-day workspace trial",
        ],
        faq: { title: "About the website audit.", items: faqs.websiteAudit },
        cta: {
          title: "Check the page that should bring the most enquiries.",
          lead: "It takes one address and no account. Then try the whole workspace free for 7 days.",
          actions: [
            { label: "Check a page", href: "#check" },
            { label: "Try the workspace", href: routes.workspace },
          ],
          note: {
            title: "What the audit can’t tell you",
            body: "It reads one public page the way a search engine would. It can’t confirm whether Google has indexed the page or where it ranks.",
          },
        },
        related: [
          {
            step: "Check",
            name: "AI SEO",
            line: "See which businesses AI answers recommend.",
            href: routes.aiSeo,
          },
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
        ],
      }}
    />
  );
}
