import Link from "next/link";
import type { ReactNode } from "react";
import { SiteShell } from "./SiteShell";
import { Faq } from "./Faq";
import type { FaqItem } from "./faqs";

type Action = { label: string; href: string };

export type ExampleCard = {
  /** Short tag above the card, e.g. "Before" or "After". */
  tag: string;
  tone: "plain" | "good" | "learn" | "buy";
  query: string;
  body: string;
  facts: [string, string][];
};

export type RelatedLink = {
  step: string;
  name: string;
  line: string;
  href: string;
};

export type FeatureContent = {
  label: string;
  title: string;
  sub: string;
  primary: Action;
  secondary: Action;
  /** Right-hand side of the hero: a product mock. */
  visual?: ReactNode;
  /** Replaces the whole hero, for a page whose hero runs a live tool. */
  hero?: ReactNode;
  approach: { title: string; lead: string; rows: [string, string][] };
  features: {
    title: string;
    items: { name: string; body: string; soon?: boolean; note?: string }[];
  };
  example: { title: string; lead: string; cards: ExampleCard[] };
  also: string[];
  faq: { title: string; items: FaqItem[] };
  cta: {
    title: string;
    lead: string;
    note: { title: string; body: string };
    /** Defaults to the hero's two buttons. */
    actions?: Action[];
  };
  related: RelatedLink[];
};

/**
 * Shared layout for the platform pages: hero, our approach, what's inside,
 * an example, also included, questions, closing call to action and the
 * next tools in the loop. Keyword research follows the same order by hand.
 */
export function FeaturePage({ content: c }: { content: FeatureContent }) {
  return (
    <SiteShell>
      {c.hero ?? (
        <section className="hero hero--feature" aria-labelledby="hero-title">
          <div className="container hero__inner">
            <div>
              <p className="label">{c.label}</p>
              <h1 id="hero-title">{c.title}</h1>
              <p className="hero__sub">{c.sub}</p>
              <div className="btn-row" style={{ marginTop: "var(--space-8)" }}>
                <Link className="btn btn--primary" href={c.primary.href}>
                  {c.primary.label}
                </Link>
                <Link className="btn btn--ghost-light" href={c.secondary.href}>
                  {c.secondary.label}
                </Link>
              </div>
            </div>
            <div className="hero__tabs">{c.visual}</div>
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="approach-title">
        <div className="container">
          <div className="section-head section-head--split">
            <div>
              <p className="label">Our approach</p>
              <h2 id="approach-title">{c.approach.title}</h2>
            </div>
            <p className="lead">{c.approach.lead}</p>
          </div>
          <div
            className="approach"
            role="table"
            aria-label={`How Seofonic compares with most tools`}
          >
            <div className="approach__row approach__head" role="row">
              <span role="columnheader">Most tools</span>
              <span role="columnheader">Seofonic</span>
            </div>
            {c.approach.rows.map(([them, us]) => (
              <div className="approach__row" role="row" key={them}>
                <p className="approach__them" role="cell">
                  {them}
                </p>
                <p className="approach__us" role="cell">
                  {us}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section section--alt"
        aria-labelledby="features-title"
      >
        <div className="container">
          <div className="section-head">
            <p className="label">What’s inside</p>
            <h2 id="features-title">{c.features.title}</h2>
          </div>
          <div className="feature-grid">
            {c.features.items.map((item) => (
              <div className="feature-cell" key={item.name}>
                <h3>
                  {item.name}
                  {item.soon && (
                    <>
                      {" "}
                      <span className="tag tag--soon">Coming soon</span>
                    </>
                  )}
                </h3>
                <p>{item.body}</p>
                {item.note && <p className="feature-cell__note">{item.note}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="example-title">
        <div className="container">
          <div className="section-head">
            <p className="label">An example</p>
            <h2 id="example-title">{c.example.title}</h2>
            <p className="lead">{c.example.lead}</p>
          </div>
          <div className="example">
            {c.example.cards.map((card) => (
              <article className="example__card" key={card.tag}>
                <span className={`intent intent--${card.tone}`}>
                  {card.tag}
                </span>
                <p className="example__query">{card.query}</p>
                <p>{card.body}</p>
                <dl>
                  {card.facts.map(([term, detail]) => (
                    <div key={term} className="example__fact">
                      <dt>{term}</dt>
                      <dd>{detail}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="section section--tight section--alt"
        aria-labelledby="also-title"
      >
        <div className="container">
          <h2 id="also-title" className="visually-hidden">
            Also included
          </h2>
          <p className="label">Also included</p>
          <ul className="also" role="list">
            {c.also.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--ruled" aria-labelledby="faq-title">
        <div className="container split" style={{ alignItems: "start" }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <p className="label">Questions</p>
            <h2 id="faq-title">{c.faq.title}</h2>
          </div>
          <Faq items={c.faq.items} />
        </div>
      </section>

      <section className="cta-band" aria-labelledby="cta-title">
        <div className="container cta-band__inner">
          <div>
            <h2 id="cta-title">{c.cta.title}</h2>
            <p className="lead">{c.cta.lead}</p>
            <div className="btn-row cta-band__actions">
              {(c.cta.actions ?? [c.primary, c.secondary]).map((a, i) => (
                <Link
                  className={`btn ${i === 0 ? "btn--primary" : "btn--ghost-light"}`}
                  href={a.href}
                  key={a.href + a.label}
                >
                  {a.label}
                </Link>
              ))}
            </div>
          </div>
          <aside className="note-card" aria-label={c.cta.note.title}>
            <p className="note-card__title">{c.cta.note.title}</p>
            <p>{c.cta.note.body}</p>
          </aside>
        </div>
      </section>

      <RelatedTools links={c.related} />
    </SiteShell>
  );
}

export function RelatedTools({
  links,
  label = "Next in the loop",
}: {
  links: RelatedLink[];
  label?: string;
}) {
  return (
    <section className="section section--tight" aria-labelledby="related-title">
      <div className="container">
        <h2 className="visually-hidden" id="related-title">
          Related tools
        </h2>
        <p className="label">{label}</p>
        <div className="related">
          {links.map((link) => (
            <Link href={link.href} key={link.href}>
              <small>{link.step}</small>
              <strong>{link.name}</strong>
              <span>{link.line}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
