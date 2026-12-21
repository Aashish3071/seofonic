import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero } from "@/components/site/PageHero";
import { RelatedTools } from "@/components/site/FeaturePage";
import { routes } from "@/components/site/routes";
import { guides, products } from "@/components/library";
import { SITE_URL, breadcrumbs, jsonLd, ogBase } from "@/lib/seo";

const item = guides.find(
  (entry) => entry.slug === "blog/blog-posts-that-bring-customers",
)!;

const seoTitle =
  "How to Write Blog Posts That Bring Customers (Not Just Readers) | Seofonic";
const imagePath = "/images/blog/buyer-decision-blog-topic-map.svg";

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
        alt: "Comparison diagram showing generic reader-only blog topics on the left versus four buyer-decision blog formats (cost factors, comparisons, timelines, and fit) on the right, each connecting to a matching service page.",
      },
    ],
  },
};

export default function BlogPostsThatBringCustomersPage() {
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
                If your blog gets visits every month but almost no enquiries, the problem is
                usually <strong>what you chose to write about</strong>, not how well you
                wrote it. Most business blogs publish broad &ldquo;what is&rdquo; explainers
                and generic tip lists that attract people looking for free information—while
                leaving the questions real buyers ask before hiring or buying unanswered.
              </p>
              <p>
                To write blog posts that actually bring customers, build your topics around{" "}
                <strong>the decisions people make right before they contact a business</strong>
                : what something costs, how long it takes, which option fits their
                situation, and what can go wrong.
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
                alt="Comparison diagram showing generic reader-only blog topics on the left versus four buyer-decision blog formats (cost factors, comparisons, timelines, and fit) on the right, each connecting to a matching service page."
                style={{ width: "100%", height: "auto", borderRadius: "var(--radius-md)" }}
              />
              <figcaption
                style={{
                  marginTop: "var(--space-3)",
                  fontSize: "var(--text-sm)",
                  color: "var(--ink-muted)",
                }}
              >
                Illustrative topic map: shift from broad definitions to the cost,
                comparison, timeline, and fit questions buyers ask before contacting you.
              </figcaption>
            </figure>

            <section>
              <span className="article__step" aria-hidden="true">
                01
              </span>
              <h2>Why most business blogs attract readers who never buy</h2>
              <p>
                There are three common reasons a blog brings views without enquiries:
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>The topic attracts students or DIYers, not buyers:</strong> A
                  landscaping company writing <em>&ldquo;10 prettiest backyard flowers&rdquo;</em>{" "}
                  attracts people browsing for inspiration. A homeowner ready to hire
                  searches <em>&ldquo;how much does backyard drainage grading cost&rdquo;</em>{" "}
                  or <em>&ldquo;retaining wall vs. sloped lawn.&rdquo;</em>
                </li>
                <li>
                  <strong>The post hides the real details:</strong> Writing 1,000 words of
                  general advice and ending with <em>&ldquo;Contact us for a quote!&rdquo;</em>{" "}
                  frustrates someone who needed a ballpark timeline, minimum order size, or
                  service area before reaching out.
                </li>
                <li>
                  <strong>
                    The post copies what already ranks without adding anything new:
                  </strong>{" "}
                  As{" "}
                  <a
                    href="https://developers.google.com/search/docs/fundamentals/creating-helpful-content"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google Search Central&apos;s people-first content guidance
                  </a>{" "}
                  notes, search systems are designed to reward original information,
                  first-hand experience, and substantial value over pages that simply
                  rewrite what other sites already say.
                </li>
              </ul>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                02
              </span>
              <h2>Four blog formats that help real buyers decide</h2>
              <p>
                Instead of brainstorming abstract blog ideas, pull your topics directly from
                the questions customers ask on phone calls, in quote emails, and during
                sales demos. Four formats consistently attract people closer to a decision:
              </p>
              <ol style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>What drives the cost (even when quotes vary):</strong> Explain
                  what is included in a standard job, what makes the price go up or down,
                  and what a typical range looks like.
                </li>
                <li>
                  <strong>Honest comparisons (&ldquo;Option A vs. Option B&rdquo;):</strong>{" "}
                  Help a buyer choose between two materials, two service tiers, or doing it
                  in-house versus hiring a team.
                </li>
                <li>
                  <strong>Timelines and what to prepare:</strong> Walk through how long the
                  work takes from first call to completion, and what delays a project.
                </li>
                <li>
                  <strong>Who it is—and isn&apos;t—a good fit for:</strong> Stating who
                  your service is <em>not</em> built for builds immediate trust with the
                  customers who <em>are</em> a fit, and saves your team from quoting
                  poor-fit enquiries.
                </li>
              </ol>

              <h3>Illustrative topic swap table</h3>
              <p style={{ fontSize: "var(--text-sm)", fontStyle: "italic" }}>
                The examples below are illustrative to show how to shift a topic from
                general interest to a buying decision.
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
                      <th style={{ padding: "8px 10px" }}>Business Type</th>
                      <th style={{ padding: "8px 10px" }}>Topic for Casual Readers</th>
                      <th style={{ padding: "8px 10px" }}>Topic for Real Buyers</th>
                      <th style={{ padding: "8px 10px" }}>Natural Next Step</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "8px 10px", fontWeight: 600 }}>
                        Local roofer
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;Why roof maintenance matters&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;Roof repair vs. full replacement: 5 signs you only need a
                        patch&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>Link to roof inspection page</td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "8px 10px", fontWeight: 600 }}>
                        Bookkeeping firm
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;What is accrual accounting?&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;Monthly bookkeeping cost for a 10-person business: what
                        changes the fee&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Link to pricing &amp; consultation page
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "8px 10px", fontWeight: 600 }}>
                        B2B software team
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;10 productivity tips for remote teams&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;How to migrate from spreadsheets without losing client
                        history&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        Link to product walkthrough or trial
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                03
              </span>
              <h2>How to write the post so readers trust you enough to enquire</h2>
              <p>
                Once you pick a buyer-decision topic, keep the structure simple and honest:
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Answer the main question in the first two paragraphs:</strong>{" "}
                  Don&apos;t make a busy buyer scroll past five paragraphs of background
                  story to find out whether a project takes two days or six weeks.
                </li>
                <li>
                  <strong>Use real numbers, ranges, and conditions:</strong> Specifics—like
                  minimum order sizes, turnaround times, or geographic limits—are what
                  separate a useful business article from generic filler.
                </li>
                <li>
                  <strong>Show what you have actually seen:</strong> Share one real
                  constraint, common mistake, or photo from your team&apos;s work instead of
                  repeating textbook definitions.
                </li>
                <li>
                  <strong>Avoid sounding like a commercial:</strong> If you are comparing
                  two options, state clearly when the cheaper or simpler option is enough.
                  Readers trust a business that does not push the most expensive choice in
                  every scenario.
                </li>
              </ul>
              <p>
                Then connect the post to <strong>one clear next step</strong>: if it
                explains what affects pricing, link to your pricing or quote page; if it
                explains how to check a website issue yourself, link to a relevant tool such
                as a <Link href={routes.websiteAudit}>free website audit on Seofonic</Link>.
              </p>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                04
              </span>
              <h2>How this works for local businesses, B2B teams, and agencies</h2>
              <p>
                <strong>Local businesses</strong> can ask whoever answers the phone for the
                last five questions customers asked before booking, turn each into a
                plain-English post with service areas and realistic timeframes, and link
                straight to the booking page. (Pair this with our{" "}
                <Link href="/blog/service-page">
                  final pre-publish service page check
                </Link>{" "}
                so the destination answers pricing and booking questions too.)
              </p>
              <p>
                <strong>Marketing and B2B teams</strong> can check which posts bring visits
                in <Link href={routes.searchPerformance}>Seofonic Search Performance</Link>{" "}
                versus which pages lead to enquiries, use{" "}
                <Link href={routes.keywordResearch}>Seofonic Keyword Research</Link> to
                prioritize buyer-decision queries, and run drafts through{" "}
                <Link href={routes.contentReview}>Seofonic Content Review</Link> to spot
                unanswered customer questions before publishing.
              </p>
              <p>
                <strong>Agencies</strong> can build client content calendars from real
                sales-call notes and support tickets, then follow{" "}
                <Link href={routes.guide}>Seofonic&apos;s 30-day SEO guide</Link> to
                improve one page at a time.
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
