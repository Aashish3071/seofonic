import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero } from "@/components/site/PageHero";
import { RelatedTools } from "@/components/site/FeaturePage";
import { routes } from "@/components/site/routes";
import { guides, products } from "@/components/library";
import { SITE_URL, breadcrumbs, jsonLd, ogBase } from "@/lib/seo";

const item = guides.find(
  (entry) => entry.slug === "blog/small-business-seo-checklist",
)!;

const seoTitle =
  "Website SEO Checklist for Small Business (Priority Order, Plain English) | Seofonic";
const imagePath = "/images/blog/small-business-seo-checklist-order.svg";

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
        alt: "Vertical 5-phase flowchart showing the recommended priority order for a small business SEO checklist: indexing on Google and Bing, clear search listings, dedicated service pages, mobile parity and enquiry path, and verifiable business facts for buyers and AI search.",
      },
    ],
  },
};

export default function SmallBusinessSeoChecklistPage() {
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
                If you want a practical{" "}
                <strong>website SEO checklist for a small business</strong>, work in order:{" "}
                <strong>
                  first confirm search engines can index your site, then make your listings
                  clear, then strengthen your core service pages, check mobile usability,
                  and make your business facts easy to verify.
                </strong>{" "}
                Fixing advanced items before those basics wastes time and brings little
                return.
              </p>
              <p>
                Below is a plain-English checklist built around official Google Search
                Central and Microsoft Bing Webmaster documentation—without outdated rules
                about fixed character limits or secret ranking tricks.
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
                alt="Vertical 5-phase flowchart showing the recommended priority order for a small business SEO checklist: indexing on Google and Bing, clear search listings, dedicated service pages, mobile parity and enquiry path, and verifiable business facts for buyers and AI search."
                style={{ width: "100%", height: "auto", borderRadius: "var(--radius-md)" }}
              />
              <figcaption
                style={{
                  marginTop: "var(--space-3)",
                  fontSize: "var(--text-sm)",
                  color: "var(--ink-muted)",
                }}
              >
                Priority order: complete Phases 1 and 2 before spending time on advanced
                tweaks or content expansion.
              </figcaption>
            </figure>

            <section>
              <span className="article__step" aria-hidden="true">
                01
              </span>
              <h2>Phase 1: Confirm Google and Bing can actually find your pages</h2>
              <p>
                If a page cannot be crawled or indexed, nothing else on this checklist
                matters.
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Verify your site in Google Search Console:</strong> Use the{" "}
                  <a
                    href="https://search.google.com/search-console"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google Search Console
                  </a>{" "}
                  URL Inspection tool on your homepage and top service page to confirm they
                  show <em>&ldquo;URL is on Google.&rdquo;</em>
                </li>
                <li>
                  <strong>Verify your site in Bing Webmaster Tools:</strong> Import your
                  verified property from Google Search Console into{" "}
                  <a
                    href="https://www.bing.com/webmasters"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Bing Webmaster Tools
                  </a>{" "}
                  so you also cover Bing and Microsoft Copilot grounding.
                </li>
                <li>
                  <strong>Check for accidental blocks:</strong> Confirm important pages do
                  not carry a leftover <code>noindex</code> tag from a launch or redesign,
                  and check that <code>robots.txt</code> does not block your main service
                  pages.
                </li>
                <li>
                  <strong>Submit one clean XML sitemap:</strong> Include only the live,
                  working pages you actually want people to find in search.
                </li>
                <li>
                  <strong>Use one consistent web address:</strong> Make sure your site
                  loads cleanly on <code>https://</code> and either <code>www</code> or
                  non-<code>www</code> (not both as separate duplicate versions).
                </li>
              </ul>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                02
              </span>
              <h2>Phase 2: Make your search listing clear enough to click</h2>
              <p>
                Before a customer ever sees your website, they see your{" "}
                <strong>title link</strong> and short description in search results.
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Give every page a specific, unique title:</strong> Replace vague
                  labels like <em>&ldquo;Home&rdquo;</em> or{" "}
                  <em>&ldquo;Our Services&rdquo;</em> with the actual service, business
                  name, and location (if you serve a specific area). See our quick exercise
                  on <Link href="/blog/page-titles">rewriting a vague page title</Link>.
                </li>
                <li>
                  <strong>Write a descriptive meta description:</strong> Summarize what the
                  page actually helps the buyer do—such as what is included, where you
                  operate, or how quotes work.
                </li>
                <li>
                  <strong>Use one clear main heading (H1):</strong> Make the largest
                  headline at the top of the page match the promise in your search listing,
                  followed by logical subheadings (H2, H3) that scan cleanly.
                </li>
              </ul>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                03
              </span>
              <h2>Phase 3: Give every core service its own clear page</h2>
              <p>
                A single homepage listing ten services rarely answers a buyer&apos;s
                specific question well.
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Create one dedicated page per main service:</strong> If you offer
                  roof repairs, gutter cleaning, and skylight installs, give each one its
                  own page instead of bundling them into a bullet list.
                </li>
                <li>
                  <strong>Answer the questions buyers ask before contacting you:</strong>{" "}
                  State what is included, your service area, typical timelines, pricing
                  structure (or what changes the quote), and who the service is best for.
                  Walk through our{" "}
                  <Link href="/blog/service-page">
                    final pre-publish service page check
                  </Link>{" "}
                  before launching any new page.
                </li>
                <li>
                  <strong>Write blog posts around real buying decisions:</strong> Skip
                  generic <em>&ldquo;what is&rdquo;</em> filler posts and focus on cost
                  factors, honest comparisons, timelines, and common mistakes—see{" "}
                  <Link href="/blog/blog-posts-that-bring-customers">
                    how to write blog posts that bring customers
                  </Link>
                  .
                </li>
                <li>
                  <strong>Add one clear next step:</strong> Every commercial page should
                  have an obvious button or link to book, call, or request a quote.
                </li>
              </ul>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                04
              </span>
              <h2>Phase 4: Check the mobile version</h2>
              <p>
                According to{" "}
                <a
                  href="https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Search Central&apos;s mobile-first indexing documentation
                </a>
                , Google predominantly uses the <strong>mobile version</strong> of your
                site for indexing and ranking.
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Keep desktop and mobile content equivalent:</strong> Make sure
                  your main copy, headings, pricing details, and images appear on
                  mobile—not just on desktop.
                </li>
                <li>
                  <strong>Keep metadata consistent:</strong> Verify that title tags,
                  descriptions, and robots tags match across mobile and desktop.
                </li>
                <li>
                  <strong>Test the full enquiry path on your phone:</strong> Tap your
                  booking button, fill out the quote form, and confirm buttons are easy to
                  read and tap without zooming.
                </li>
                <li>
                  <strong>Add descriptive alt text to meaningful images:</strong> Describe
                  what real photos or diagrams show so both accessibility tools and search
                  engines understand them.
                </li>
              </ul>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                05
              </span>
              <h2>
                Phase 5: Make your business details easy for buyers and AI tools to verify
              </h2>
              <p>
                As{" "}
                <a
                  href="https://developers.google.com/search/docs/appearance/ai-features"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Search Central&apos;s AI features documentation
                </a>{" "}
                explains, features like <strong>AI Overviews</strong> and{" "}
                <strong>AI Mode</strong> rely on Google&apos;s core ranking systems and
                corroborate claims against clear, crawlable web pages.
              </p>
              <ul style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Match your basic business details everywhere:</strong> Keep your
                  business name, address/service area, phone number, hours, and core
                  services consistent across your website, Google Business Profile, and key
                  directories.
                </li>
                <li>
                  <strong>Replace vague slogans with concrete facts:</strong> Say{" "}
                  <em>
                    &ldquo;Licensed plumber serving Austin since 2016 with flat-rate
                    dispatch fees&rdquo;
                  </em>{" "}
                  instead of{" "}
                  <em>&ldquo;Reliable solutions tailored to your needs.&rdquo;</em>
                </li>
                <li>
                  <strong>Check why competitors get mentioned in AI answers:</strong> Test
                  3–5 unbranded buyer questions and inspect which URLs get cited—see our
                  guide on{" "}
                  <Link href="/blog/why-ai-recommends-competitors">
                    auditing why AI recommends competitors instead of your business
                  </Link>
                  .
                </li>
              </ul>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                06
              </span>
              <h2>Three common checklist items you can stop stressing over</h2>
              <ol style={{ paddingLeft: "1.25rem", display: "grid", gap: "0.6rem" }}>
                <li>
                  <strong>Fixed &ldquo;60-character&rdquo; title limits:</strong>{" "}
                  <a
                    href="https://developers.google.com/search/docs/appearance/title-link"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google&apos;s title link documentation
                  </a>{" "}
                  explicitly states there is <strong>no strict character limit</strong>
                  —titles are truncated to fit device width. Focus on being concise and
                  putting key service words first, not counting to 59 characters.
                </li>
                <li>
                  <strong>Keyword density percentages:</strong> Repeat your service
                  naturally where a human expects it. Stuffing phrases into every sentence
                  hurts readability and trust.
                </li>
                <li>
                  <strong>
                    Treating schema markup or <code>llms.txt</code> as guaranteed rankings
                    or AI citations:
                  </strong>{" "}
                  Neither guarantees higher positions or AI recommendations. Fix
                  crawlability, clarity, and real-world accuracy first.
                </li>
              </ol>
              <p>
                Ready to start? Pick your single most important service page, run a free
                check on <Link href={routes.websiteAudit}>Seofonic Website Audit</Link>,
                and work through Phases 1–5 one step at a time—or explore{" "}
                <Link href={routes.smallBusinesses}>Seofonic for small businesses</Link>{" "}
                and our <Link href={routes.guide}>30-day SEO guide</Link>.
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
