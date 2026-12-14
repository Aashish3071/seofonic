import Link from "next/link";
import { guides, products } from "../library";
import { SiteShell } from "./SiteShell";
import { PageHero } from "./PageHero";
import { RelatedTools } from "./FeaturePage";
import { routes } from "./routes";

type Guide = (typeof guides)[number];

/** One blog article: numbered sections, the tool that helps, more articles. */
export function ArticlePage({ item }: { item: Guide }) {
  const tool = products[item.tool];
  const others = guides.filter((g) => g.slug !== item.slug);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: item.name,
    description: item.summary,
    publisher: { "@type": "Organization", name: "Seofonic" },
    mainEntityOfPage: `https://www.seofonic.com/${item.slug}`,
  };
  return (
    <SiteShell>
      <PageHero label="Blog" title={item.name}>
        {item.summary}
      </PageHero>
      <section className="section">
        <div className="container article-layout">
          <article className="article">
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
    </SiteShell>
  );
}
