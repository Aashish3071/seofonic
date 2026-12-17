import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero } from "@/components/site/PageHero";
import { RelatedTools } from "@/components/site/FeaturePage";
import { routes } from "@/components/site/routes";
import { guides, products } from "@/components/library";
import { SITE_URL, breadcrumbs, jsonLd, ogBase } from "@/lib/seo";

const item = guides.find(
  (entry) => entry.slug === "blog/why-ai-recommends-competitors",
)!;

const seoTitle =
  "Why AI Recommends Competitors Instead of Your Business (and How to Audit the Gap) | Seofonic";
const imagePath = "/images/blog/ai-competitor-evidence-audit-map.svg";

export const metadata: Metadata = {
  title: seoTitle,
  description: item.description,
  alternates: { canonical: "/" + item.slug },
  openGraph: {
    ...ogBase,
    title: item.name,
    description: item.description,
    url: "/" + item.slug,
    type: "article",
    publishedTime: item.published,
    modifiedTime: item.updated,
    images: [
      {
        url: imagePath,
        alt: "Diagram showing three evidence layers behind AI recommendations—crawler access, clear on-page facts, and third-party corroboration—mapped to concrete audit actions.",
      },
    ],
  },
};

export default function WhyAiRecommendsCompetitorsPage() {
  const tool = products[item.tool];
  const others = guides.filter((g) => g.slug !== item.slug);
  const url = `${SITE_URL}/${item.slug}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: item.name,
    description: item.description,
    datePublished: item.published,
    dateModified: item.updated,
    image: `${SITE_URL}${imagePath}`,
    author: {
      "@type": "Organization",
      name: "Seofonic",
      url: `${SITE_URL}/about`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    inLanguage: "en",
  };

  const trail = breadcrumbs([
    { name: "Blog", path: routes.blog },
    { name: item.name, path: "/" + item.slug },
  ]);

  const date = (iso: string) =>
    new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });

  return (
    <SiteShell>
      <PageHero label="Blog" title={item.name}>
        {item.summary}
      </PageHero>

      <section className="section">
        <div className="container article-layout">
          <article className="article">
            <div className="article__meta">
              By the <Link href={routes.about}>Seofonic team</Link> · Published{" "}
              <time dateTime={item.published}>{date(item.published)}</time>
            </div>

            <section>
              <p>
                When ChatGPT, Google AI Overviews, or Microsoft Copilot recommends your
                competitors on a buyer question and leaves your business out, it is not
                judging the quality of your work. When AI search tools use live web
                retrieval, they recommend the brands whose{" "}
                <strong>public evidence</strong>—across their own pages, third-party
                reviews, and industry comparisons—best matches the specific sub-questions
                inside the prompt.
              </p>
              <p>
                To close that gap, you do not need secret markup or guaranteed-ranking
                shortcuts. You need a structured audit of <strong>who gets cited</strong>,{" "}
                <strong>what claim each cited page supports</strong>, and{" "}
                <strong>where your own evidence is missing, vague, or blocked</strong>.
              </p>
            </section>

            <figure
              style={{
                border: "1px solid var(--line)",
                borderRadius: "var(--radius-lg)",
                padding: "var(--space-4)",
                background: "var(--bg-alt)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePath}
                alt="Diagram showing three evidence layers behind AI recommendations—crawler access, clear on-page facts, and third-party corroboration—mapped to concrete audit actions."
                style={{ width: "100%", height: "auto", borderRadius: "var(--radius-md)" }}
              />
              <figcaption
                style={{
                  marginTop: "var(--space-3)",
                  fontSize: "var(--text-sm)",
                  color: "var(--ink-muted)",
                }}
              >
                Illustrative audit framework: inspect crawler access, on-page specificity,
                and third-party citations before deciding what to fix first.
              </figcaption>
            </figure>

            <section>
              <span className="article__step" aria-hidden="true">
                01
              </span>
              <h2>Why AI systems pick competitors</h2>
              <p>
                Modern AI search features combine language generation with web retrieval:
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  According to{" "}
                  <a
                    href="https://developers.google.com/search/docs/appearance/ai-features"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google Search Central&apos;s documentation on AI features
                  </a>
                  , <strong>AI Overviews</strong> and <strong>AI Mode</strong> rely on
                  Google&apos;s core Search ranking systems paired with
                  retrieval-augmented generation (RAG) and <strong>query fan-out</strong>
                  —issuing concurrent sub-queries to gather pages that corroborate
                  specific claims.
                </li>
                <li>
                  Microsoft&apos;s{" "}
                  <a
                    href="https://blogs.bing.com/webmaster"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Bing Webmaster Blog
                  </a>{" "}
                  similarly explains that Copilot and Bing AI summaries rely on core
                  crawling and indexing plus internal <strong>Grounding Queries</strong>{" "}
                  to retrieve supporting pages.
                </li>
                <li>
                  For ChatGPT search,{" "}
                  <a
                    href="https://platform.openai.com/docs/bots"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    OpenAI&apos;s crawler documentation
                  </a>{" "}
                  notes that <code>OAI-SearchBot</code> indexes pages specifically for
                  search retrieval and citations, separate from <code>GPTBot</code> (model
                  training).
                </li>
              </ul>
              <p>
                Because these systems corroborate answers against retrieved pages, a
                competitor with clearer, crawlable, and independently confirmed facts will
                often be surfaced over a better business whose website relies on broad
                slogans.
              </p>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                02
              </span>
              <h2>Three places an AI recommendation gap usually lives</h2>

              <h3>1. Crawler access and rendering gaps</h3>
              <p>
                Before an AI search tool can cite your page, its crawler must fetch and
                read your content. Check <code>robots.txt</code> and firewall/CDN logs to
                confirm you are not blocking <code>Googlebot</code>, <code>Bingbot</code>,
                or <code>OAI-SearchBot</code>. Confirm important service and pricing pages
                do not carry <code>noindex</code> or <code>nosnippet</code> tags, and make
                sure core copy (pricing tiers, eligibility rules, service areas) appears in
                server-rendered HTML rather than only after client-side JavaScript runs.
              </p>

              <h3>
                2. Vague on-page copy that cannot corroborate specific buyer sub-questions
              </h3>
              <p>
                When a buyer asks, <em>&ldquo;best payroll software for a 20-person remote team&rdquo;</em>{" "}
                or <em>&ldquo;emergency plumber in Austin with upfront pricing,&rdquo;</em>{" "}
                query fan-out looks for pages that explicitly confirm those conditions. If a
                competitor&apos;s page states transparent pricing rules, service boundaries,
                and licensing details while yours uses broad slogans, the retrieval system
                has concrete facts to quote from them and nothing verifiable to pull from
                you. Aligning with{" "}
                <a
                  href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google&apos;s people-first content guidance
                </a>
                —making it clear <strong>who</strong> is behind the business,{" "}
                <strong>what</strong> is included, <strong>who</strong> it is for, and{" "}
                <strong>what</strong> conditions apply—gives both buyers and retrieval
                systems facts they can verify.
              </p>

              <h3>3. Third-party corroboration (reviews, directories, and comparisons)</h3>
              <p>
                For <em>&ldquo;best X for Y&rdquo;</em> prompts, AI answers rarely rely on
                a vendor&apos;s homepage alone. They frequently synthesize and cite
                third-party sources: review platforms, industry roundups, local
                directories, and community discussions. If competitors appear in five
                independent comparison articles or category directories and your business
                appears in none, AI answers have far more external corroboration for those
                competitors.
              </p>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                03
              </span>
              <h2>How to run a 20-minute competitor citation audit</h2>
              <p>
                Pick <strong>3 to 5 unbranded buyer prompts</strong> where competitors
                appear and you do not. Run each prompt across <strong>3 to 5 runs</strong>{" "}
                (with web search enabled) on the platforms your buyers use, and log the{" "}
                <strong>cited URLs</strong>—not just the brand names. Classify whether
                each cited link is a first-party product/service page, a comparison guide,
                or a third-party directory or review site.
              </p>

              <h3>Illustrative competitor evidence audit table</h3>
              <p style={{ fontSize: "var(--text-sm)", fontStyle: "italic" }}>
                The table below is an illustrative example showing how to log a competitor
                gap audit. It does not represent measured results for a real business.
              </p>
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "var(--text-sm)",
                    textAlign: "left",
                  }}
                >
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--line)" }}>
                      <th style={{ padding: "8px 10px" }}>Buyer Prompt (Search ON)</th>
                      <th style={{ padding: "8px 10px" }}>Competitor Cited URL</th>
                      <th style={{ padding: "8px 10px" }}>Sub-Claim Supported</th>
                      <th style={{ padding: "8px 10px" }}>Your Current Gap</th>
                      <th style={{ padding: "8px 10px" }}>Concrete Fix</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;B2B IT support for 30-person Chicago offices&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <code>competitor.example/chicago-msp</code>
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Lists 15-min SLA, Chicago Loop on-site coverage, and minimum seat
                        count.
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Your <code>/services</code> page mentions &ldquo;Midwest IT
                        support&rdquo; with no SLA or seat range.
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Add city coverage, response-time SLA, and team-size fit to your
                        service page.
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;best invoice tool for freelance designers&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <code>review-site.example/best-invoicing</code>
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Third-party roundup comparing fees, Stripe support, and client
                        portals.
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Your brand is absent from that directory; profile elsewhere lacks
                        pricing.
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Update existing directory profiles with current pricing and request
                        inclusion in relevant roundups.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                04
              </span>
              <h2>What to fix first: local businesses, B2B/SaaS teams, and agencies</h2>
              <p>
                <strong>Local businesses</strong> should start with service-area clarity
                and directory consistency: put exact cities/postcodes, hours, pricing
                structure, and core services in plain text on your main service pages, then
                audit local directories and review profiles for missing or outdated details.
              </p>
              <p>
                <strong>B2B and SaaS teams</strong> should start with use-case, pricing,
                and integration specificity. You can use{" "}
                <Link href={routes.competitorResearch}>Seofonic Competitor Research</Link>{" "}
                alongside <Link href={routes.aiSeo}>Seofonic AI SEO</Link> to compare topic
                coverage and track how AI answers reference your brand versus competitors.
              </p>
              <p>
                <strong>Agencies managing multiple domains</strong> can standardize a
                quarterly competitor citation audit alongside a{" "}
                <Link href={routes.websiteAudit}>website health audit</Link> to rule out{" "}
                <code>robots.txt</code>, <code>noindex</code>, or missing-heading issues
                before rewriting copy—see{" "}
                <Link href={routes.agencies}>Seofonic for agencies</Link> for multi-site
                workflows.
              </p>
              <p>
                As a baseline, verify crawler access first, audit 3–5 unbranded prompts
                across multiple runs, replace vague slogans with verifiable facts (without
                relying on <code>llms.txt</code> or schema markup as a promised shortcut),
                and keep external directory profiles accurate.
              </p>
            </section>
          </article>

          <aside className="article-aside" aria-label="Try it on your site">
            <p className="label">Try it on your site</p>
            <p className="article-aside__title">{tool.name}</p>
            <p>{tool.summary}</p>
            <Link className="btn btn--primary btn--sm" href={"/" + tool.slug}>
              {tool.tab === "audit"
                ? "Check a page, free"
                : `See ${tool.name.toLowerCase()}`}
            </Link>
            <Link className="text-link" href={routes.blog}>
              All articles
            </Link>
          </aside>
        </div>
      </section>

      <RelatedTools
        label="More from the blog"
        links={others.map((g) => ({
          step: "Article",
          name: g.name,
          line: g.summary,
          href: "/" + g.slug,
        }))}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd([structuredData, trail]) }}
      />
    </SiteShell>
  );
}
