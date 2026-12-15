import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero } from "@/components/site/PageHero";
import { RelatedTools } from "@/components/site/FeaturePage";
import { routes } from "@/components/site/routes";
import { guides, products } from "@/components/library";
import { SITE_URL, breadcrumbs, jsonLd, ogBase } from "@/lib/seo";

const item = guides.find(
  (entry) => entry.slug === "blog/track-ai-brand-mentions-vs-citations",
)!;

const seoTitle = "How to Track and Report AI Brand Mentions vs. Citations | Seofonic";
const imagePath = "/images/blog/ai-visibility-four-metrics-workflow.svg";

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
        alt: "Flowchart showing four AI visibility metrics—brand mention, linked citation, recommendation, and referral visit—and which tools measure each (prompt audit, Google Search Console, Bing Webmaster Tools, and GA4).",
      },
    ],
  },
};

export default function TrackAiMentionsVsCitationsPage() {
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
                If you need to report how your brand appears in AI-generated answers,
                start by splitting one vague label—&ldquo;AI visibility&rdquo;—into four
                distinct metrics: <strong>brand mentions</strong>,{" "}
                <strong>linked citations</strong>, <strong>recommendations</strong>, and{" "}
                <strong>referral visits</strong>. Treating them as interchangeable leads to
                bad decisions, because first-party tools measure some of them directly
                while others require structured prompt testing with clear limits.
              </p>
              <p>
                Most teams get tripped up by expecting one dashboard to show everything. In
                practice, you combine three sources: first-party search reports from Google
                and Bing, referral tracking in your web analytics, and a documented prompt
                audit for conversational answers that search consoles do not cover.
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
                alt="Flowchart showing four AI visibility metrics—brand mention, linked citation, recommendation, and referral visit—and which tools measure each (prompt audit, Google Search Console, Bing Webmaster Tools, and GA4)."
                style={{ width: "100%", height: "auto", borderRadius: "var(--radius-md)" }}
              />
              <figcaption
                style={{
                  marginTop: "var(--space-3)",
                  fontSize: "var(--text-sm)",
                  color: "var(--ink-muted)",
                }}
              >
                Illustrative measurement map: combine first-party search and analytics
                reports with multi-run prompt audits to track all four AI visibility
                metrics.
              </figcaption>
            </figure>

            <section>
              <span className="article__step" aria-hidden="true">
                01
              </span>
              <h2>Define the four AI visibility metrics before you measure anything</h2>
              <p>
                Before pulling numbers for a leadership update or client report, define
                each metric in plain language so everyone reads the same scoreboard:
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
                      <th style={{ padding: "10px 12px" }}>Metric</th>
                      <th style={{ padding: "10px 12px" }}>What it means</th>
                      <th style={{ padding: "10px 12px" }}>What it tells you</th>
                      <th style={{ padding: "10px 12px" }}>What it does not prove</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>
                        Brand mention
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        The AI answer names your brand in text without necessarily linking
                        to your site.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        Basic entity recognition or recall for that prompt.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        That the user clicked, or that the AI verified the claim against
                        your site.
                      </td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>
                        Linked citation
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        The AI answer attaches a clickable source link pointing to a URL on
                        your domain.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        A retrieval system selected your page to ground or support part of
                        the answer.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        That your brand was recommended as the best option, or that anyone
                        clicked.
                      </td>
                    </tr>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>
                        Recommendation
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        The AI answer actively suggests your product, service, or business
                        as a fit for the user&apos;s need.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        Positioning strength on commercial or comparison prompts.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        Consistent placement across runs, models, or user locations.
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>
                        Referral visit
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        A user clicks a link inside an AI interface and lands on your
                        website.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        Measurable session and engagement activity on your site.
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        Total AI exposure, since many readers see a mention without
                        clicking.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p>
                Separating these four metrics prevents a common reporting error: assuming
                that a high citation count means buyers are choosing you, or assuming that
                low referral traffic means AI tools never mention your name.
              </p>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                02
              </span>
              <h2>What first-party search and analytics tools already measure</h2>
              <p>
                Use free, first-party data before spending time on manual spot-checks.
              </p>

              <h3>Google Search Console: Generative AI performance report</h3>
              <p>
                According to{" "}
                <a
                  href="https://developers.google.com/search/docs/appearance/ai-features"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Search Central&apos;s documentation on AI features
                </a>
                , generative experiences such as <strong>AI Overviews</strong> and{" "}
                <strong>AI Mode</strong> rely on Google&apos;s core search ranking systems
                paired with retrieval-augmented generation (RAG) and &ldquo;query
                fan-out,&rdquo; where the system issues related sub-queries to gather
                supporting pages. There is no special markup or secret file required to be
                eligible; standard indexing and snippet eligibility rules (such as avoiding{" "}
                <code>noindex</code> or <code>nosnippet</code> on pages you want cited)
                apply.
              </p>
              <p>
                To measure performance on those surfaces, check the{" "}
                <strong>Generative AI performance report</strong> in{" "}
                <a
                  href="https://support.google.com/webmasters/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Search Console Help
                </a>
                . It tracks clicks, impressions, and CTR for links to your site shown
                inside <strong>AI Overviews</strong> and <strong>AI Mode</strong> on Google
                Search (breakable by pages, countries, devices, and dates), and excludes
                Search Labs experiments, the standalone Gemini app, and non-Search Google
                products.
              </p>

              <h3>Bing Webmaster Tools: AI Performance report</h3>
              <p>
                Microsoft introduced the <strong>AI Performance</strong> report in public
                preview in February 2026 inside{" "}
                <a
                  href="https://www.bing.com/webmasters"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Bing Webmaster Tools
                </a>
                , documented on the{" "}
                <a
                  href="https://blogs.bing.com/webmaster"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Bing Webmaster Blog
                </a>
                . It aggregates citation activity across <strong>Microsoft Copilot</strong>,
                AI-generated summaries in Bing, and select partner integrations using
                Microsoft&apos;s grounding technology—reporting{" "}
                <strong>Total Citations</strong>, <strong>Average Cited Pages</strong>, and{" "}
                <strong>Grounding Queries</strong>, along with Citation Share, Intents,
                Topics, and Compare views.
              </p>

              <h3>Google Analytics (GA4): ChatGPT search and AI referrals</h3>
              <p>
                For ChatGPT search,{" "}
                <a
                  href="https://platform.openai.com/docs/bots"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  OpenAI&apos;s crawler and publisher documentation
                </a>{" "}
                notes that <code>OAI-SearchBot</code> indexes pages for ChatGPT search
                independently of <code>GPTBot</code> (model training), and clicks from
                ChatGPT search append <code>?utm_source=chatgpt.com</code> to destination
                URLs so you can filter them in GA4. Keep in mind that users who read a brand
                mention in an AI app and later type your brand name into a search engine or
                browser bar show up as organic branded search or direct traffic, not AI
                referrals.
              </p>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                03
              </span>
              <h2>How to run a repeatable prompt audit for unmeasured AI answers</h2>
              <p>
                First-party reports tell you about <strong>linked citations</strong> and{" "}
                <strong>referral visits</strong>, but they do not tell you whether an AI
                tool <strong>mentions</strong> or <strong>recommends</strong> your brand on
                unbranded buyer questions—or whether it recommends competitors instead.
              </p>
              <p>
                Because AI responses are probabilistic, a single screenshot proves only that
                an answer appeared once under those exact conditions. For every audit cycle,
                log six fields: <strong>platform and model</strong>,{" "}
                <strong>search/browsing mode (on vs. off)</strong>,{" "}
                <strong>exact unbranded prompt</strong>,{" "}
                <strong>date and market/language</strong>,{" "}
                <strong>number of runs per prompt (3 to 5 runs)</strong>, and{" "}
                <strong>outcome per run</strong> (mention, recommendation framing, cited URL,
                and any factual errors).
              </p>

              <h3>Illustrative prompt audit log</h3>
              <p style={{ fontSize: "var(--text-sm)", fontStyle: "italic" }}>
                The table below is an illustrative example showing how to structure a
                client or internal log. It does not represent measured results for a real
                business.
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
                      <th style={{ padding: "8px 10px" }}>Date</th>
                      <th style={{ padding: "8px 10px" }}>Platform &amp; Mode</th>
                      <th style={{ padding: "8px 10px" }}>Prompt</th>
                      <th style={{ padding: "8px 10px" }}>Runs</th>
                      <th style={{ padding: "8px 10px" }}>Mentioned</th>
                      <th style={{ padding: "8px 10px" }}>Recommended</th>
                      <th style={{ padding: "8px 10px" }}>Linked Citation</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: "1px solid var(--line)" }}>
                      <td style={{ padding: "8px 10px" }}>2026-12-15</td>
                      <td style={{ padding: "8px 10px" }}>
                        ChatGPT (Search ON, US/EN)
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;best B2B payroll software for 20-person teams&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>5</td>
                      <td style={{ padding: "8px 10px" }}>4 of 5 runs</td>
                      <td style={{ padding: "8px 10px" }}>2 of 5 runs</td>
                      <td style={{ padding: "8px 10px" }}>
                        1 of 5 (<code>example.com/payroll</code>); 3 of 5 third-party
                        reviews
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "8px 10px" }}>2026-12-15</td>
                      <td style={{ padding: "8px 10px" }}>
                        Copilot (Bing grounding, US/EN)
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        &ldquo;best B2B payroll software for 20-person teams&rdquo;
                      </td>
                      <td style={{ padding: "8px 10px" }}>5</td>
                      <td style={{ padding: "8px 10px" }}>2 of 5 runs</td>
                      <td style={{ padding: "8px 10px" }}>1 of 5 runs</td>
                      <td style={{ padding: "8px 10px" }}>
                        2 of 5 (<code>example.com/pricing</code>)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                Reporting <strong>4 of 5 runs</strong> instead of a binary{" "}
                <strong>Yes</strong> gives stakeholders an accurate picture of volatility
                and prevents overreacting to a single run.
              </p>
            </section>

            <section>
              <span className="article__step" aria-hidden="true">
                04
              </span>
              <h2>How reporting differs by business size—and common mistakes to avoid</h2>
              <p>
                <strong>Local businesses</strong> should prioritize entity accuracy and
                third-party citations (directories, maps, and review platforms) alongside
                their own pages, and check crawlability with a{" "}
                <Link href={routes.audit}>free website audit</Link>.{" "}
                <strong>Larger sites and in-house teams</strong> should pair Google Search
                Console&apos;s Generative AI report with Bing&apos;s Grounding Queries to
                find high-impression questions where competitors hold the citation link.{" "}
                <strong>Agencies managing multiple domains</strong> can standardize a
                monthly 10-to-20 prompt panel per client, report all four metrics in
                separate rows, and pair findings with concrete site edits rather than
                promising citation gains.
              </p>
              <p>
                Avoid four distortions in every report: treating <code>llms.txt</code> or
                schema markup as a citation guarantee (neither Google nor Bing treats{" "}
                <code>llms.txt</code> as a requirement or guarantee), testing only branded
                prompts, mixing browsing-off and browsing-on runs, and conflating
                third-party directory citations with direct domain citations.
              </p>
              <p>
                Ready to check your baseline? Verify crawler access (including{" "}
                <code>OAI-SearchBot</code> and <code>Bingbot</code>), export 28–90 days of
                GSC and Bing AI Performance data, and run your first multi-run prompt panel.
                You can also explore <Link href="/ai-seo">Seofonic AI SEO</Link> or follow
                our <Link href={routes.guide}>30-day SEO guide</Link> for step-by-step
                page improvements.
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
