import { audiences, guides, products } from "@/components/library";
import { SITE_URL } from "@/lib/seo";

// A plain-text guide to the site for AI assistants (https://llmstxt.org).
// Every fact here must match the live product: update it when a feature ships.
export const dynamic = "force-static";

const link = (path: string, name: string, note: string) =>
  `- [${name}](${SITE_URL}${path}): ${note}`;

export function GET() {
  const body = `# Seofonic

> Seofonic is an AI SEO workspace for small businesses, marketing teams and agencies. It checks public pages for search problems, scores which searches are worth targeting, reviews drafts before they are published and checks whether AI answers mention a business. Articles are published only after the user approves them, unless the user turns on automatic publishing.

Key facts:

- Website: ${SITE_URL}
- Free website audit: scores one public page out of 100 across 14 checks, including four for AI search readiness, with no account needed. A check that has no data for the page, such as real-visitor speed on a page with little traffic, is left out of the score.
- 7-day trial: the full workspace, free, with no card needed. It ends on its own after seven days.
- Plans: Starter ($19 a month), Growth ($39 a month) and Agency ($99 a month) are proposed prices. Plans are not on sale yet.
- Publishing: approved articles can go straight to a WordPress, Webflow, Shopify or Ghost site, through a connection the user sets up with a key they make in that builder. Any other website can receive them through a signed webhook, on the site itself or through a tool such as Zapier or Make. Users can also post an article by hand and have Seofonic check that the page is live. Taking an article down turns it back into a draft on the site; Seofonic doesn't delete posts.
- Not available yet: Google Search Console reports and Google Keyword Planner data. In the trial, keyword volumes are entered by the user; Seofonic does not fetch live search volumes yet.

## Product

${products.map((p) => link("/" + p.slug, p.name, p.summary)).join("\n")}
${link("/products", "Platform overview", "How the tools fit together: check, choose, write and measure.")}
${link("/pricing", "Pricing", "Proposed plans and what each one includes.")}

## Who it's for

${audiences.map((a) => link("/" + a.slug, a.name, a.summary)).join("\n")}

## Guides

${guides.map((g) => link("/" + g.slug, g.name, g.description)).join("\n")}
${link("/resources", "A 30-day SEO plan for one service page", "A four-stage plan for improving one page.")}

## Optional

${link("/about", "About Seofonic", "How Seofonic evaluates SEO work and what it holds to.")}
${link("/blog", "Blog", "All articles.")}
`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
