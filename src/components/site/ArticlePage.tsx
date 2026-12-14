import Link from "next/link";
import { guides, products } from "../library";
import { SiteShell } from "./SiteShell";
import { PageHero } from "./PageHero";
import { RelatedTools } from "./FeaturePage";
import { routes } from "./routes";
import { SITE_URL, breadcrumbs, jsonLd } from "@/lib/seo";

type Guide = (typeof guides)[number];

/** One blog article: numbered sections, the tool that helps, more articles. */
export function ArticlePage({ item }: { item: Guide }) {
  const tool = products[item.tool];
  const others = guides.filter((g) => g.slug !== item.slug);
  const url = `${SITE_URL}/${item.slug}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: item.name,
    description: item.description,
    datePublished: item.published,
    dateModified: item.updated,
    image: `${SITE_URL}/opengraph-image`,
    author: {
      "@type": "Organization",
      name: "Seofonic",
      url: `${SITE_URL}/about`,
    },
    publisher: { "@id": `${SITE_URL}/#organization` },
    mainEntityOfPage: url,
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
              {item.updated !== item.published && (
                <>
                  {" "}
                  · Updated{" "}
                  <time dateTime={item.updated}>{date(item.updated)}</time>
                </>
              )}
            </div>
            {item.sections.map(([title, body], i) => (
              <section key={title}>
                <span className="article__step" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2>{title}</h2>
                <p>{body}</p>
              </section>
            ))}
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
