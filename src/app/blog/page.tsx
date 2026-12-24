import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero, CtaBand } from "@/components/site/PageHero";
import { routes } from "@/components/site/routes";
import { guides, products } from "@/components/library";

const title = "Seofonic blog | Writing and reviewing business websites";
const description =
  "Practical examples of improving a search listing, answering customer questions, checking service promises and tracing AI citations.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.blog },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.blog,
  },
};

/** Card titles for the index, written as the job each article helps with. */
const cards: Record<string, { name: string; summary: string }> = {
  "blog/page-titles": {
    name: "Give each service a recognisable title",
    summary:
      "See how a curtain alterations business can make a page easier to pick out in a list of search results.",
  },
  "blog/customer-questions": {
    name: "Choose between an FAQ and a guide",
    summary:
      "Weekend delivery needs a short answer. Sending orders to twenty offices takes a different kind of explanation.",
  },
  "blog/service-page": {
    name: "Test the journey from price to booking",
    summary:
      "Follow a customer trying to book a cleaner before moving day. Check the conditions that might stop them.",
  },
  "blog/ai-citations": {
    name: "Check an AI recommendation",
    summary:
      "A swimming school gets a mention while a directory gets the link. Find out which details a parent can verify.",
  },
  "blog/track-ai-brand-mentions-vs-citations": {
    name: "Track and report AI brand mentions vs. citations",
    summary:
      "Separate mentions, linked citations, recommendations, and referral visits using Search Console, Bing Webmaster Tools, GA4, and prompt audits.",
  },
  "blog/why-ai-recommends-competitors": {
    name: "Audit why AI recommends competitors instead of you",
    summary:
      "Inspect crawler access, vague on-page claims, and third-party citation gaps when competitors appear in AI answers.",
  },
  "blog/blog-posts-that-bring-customers": {
    name: "Write blog posts that bring customers, not just readers",
    summary:
      "Shift from broad tip lists to cost, comparison, timeline, and fit questions that help real buyers decide.",
  },
  "blog/small-business-seo-checklist": {
    name: "Website SEO checklist for small business",
    summary:
      "A plain-English, 5-phase checklist covering indexing, search listings, service pages, mobile parity, and verifiable facts.",
  },
};

export default function BlogPage() {
  return (
    <SiteShell>
      <PageHero label="Blog" title="What would a customer need to know?">
        Practical editing exercises for anyone who writes a business website or
        reviews one for a client.
      </PageHero>
      <section className="section" aria-labelledby="articles-title">
        <div className="container">
          <h2 className="visually-hidden" id="articles-title">
            Articles
          </h2>
          <div className="grid grid--2 posts">
            {guides.map((guide) => {
              const card = cards[guide.slug];
              const tool = products[guide.tool];
              return (
                <article className="card post" key={guide.slug}>
                  <span className="tag">{tool.name}</span>
                  <h3>
                    <Link href={"/" + guide.slug}>{card.name}</Link>
                  </h3>
                  <p>{card.summary}</p>
                  <div className="card__foot">
                    <span className="post__meta">
                      {guide.sections.length} steps
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <section className="section section--tight" aria-labelledby="guide-title">
        <div className="container free-strip">
          <div>
            <strong id="guide-title">Want a plan for the whole month?</strong>
            <p>
              The 30-day guide takes one service page from a baseline to a
              measured change.
            </p>
          </div>
          <Link className="btn btn--secondary" href={routes.guide}>
            Read the 30-day guide
          </Link>
        </div>
      </section>
      <CtaBand
        title="Try the method on your own page."
        lead="Check one page free, or try every tool in the workspace for 7 days."
        actions={[
          { label: "Check my website", href: routes.audit },
          { label: "Try the workspace", href: routes.workspace },
        ]}
        note={{
          title: "Examples, not case studies",
          body: "The businesses in these articles are made up to show the method. Check every detail against your own business.",
        }}
      />
    </SiteShell>
  );
}
