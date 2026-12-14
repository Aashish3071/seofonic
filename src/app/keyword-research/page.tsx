import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { routes } from "@/components/site/routes";
import { Faq } from "@/components/site/Faq";
import { faqs } from "@/components/site/faqs";
import { Tabs } from "@/components/site/Tabs";
import { Calculator } from "@/components/site/Calculator";

export const metadata: Metadata = {
  title: "Keyword research that ranks searches by value | Seofonic",
  description:
    "Seofonic scores each search by what it's worth to your business, so you write the pages that bring enquiries first.",
  alternates: { canonical: "/keyword-research" },
  openGraph: {
    ...ogBase,
    title: "Keyword research that ranks searches by value | Seofonic",
    description:
      "Seofonic scores each search by what it's worth to your business, so you write the pages that bring enquiries first.",
    url: "/keyword-research",
  },
};

export default function KeywordResearchPage() {
  return (
    <SiteShell>
      {/* 1. Hero */}
      <section className="hero hero--feature" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div>
            <p className="label">Keyword research</p>
            <h1 id="hero-title">
              Stop writing for searches that never turn into customers.
            </h1>
            <p className="hero__sub">
              Seofonic scores each search by what it’s worth to your business,
              so you write the pages that bring enquiries first.
            </p>
            <div className="btn-row" style={{ marginTop: "var(--space-8)" }}>
              <Link className="btn btn--primary" href={routes.workspace}>
                Try keyword research
              </Link>
              <Link className="btn btn--ghost-light" href={routes.audit}>
                Check my website, free
              </Link>
            </div>
          </div>
          <Tabs className="hero__tabs">
            <div
              className="tabs__list"
              role="tablist"
              aria-label="Keyword research features"
            >
              <button
                className="tabs__tab"
                role="tab"
                id="tab-score"
                aria-controls="panel-score"
                aria-selected="true"
              >
                Score each search
              </button>
              <button
                className="tabs__tab"
                role="tab"
                id="tab-intent"
                aria-controls="panel-intent"
                aria-selected="false"
                tabIndex={-1}
              >
                Spot buyer intent
              </button>
              <button
                className="tabs__tab"
                role="tab"
                id="tab-gaps"
                aria-controls="panel-gaps"
                aria-selected="false"
                tabIndex={-1}
              >
                Find coverage gaps
              </button>
              <button
                className="tabs__tab"
                role="tab"
                id="tab-plan"
                aria-controls="panel-plan"
                aria-selected="false"
                tabIndex={-1}
              >
                Plan the page
              </button>
            </div>
            <div
              className="tabs__panel"
              role="tabpanel"
              id="panel-score"
              aria-labelledby="tab-score"
              tabIndex={0}
            >
              <div className="ui ui--lift">
                <div className="ui__panel-head">
                  Searches for Ember Street Bakery <span>Sorted by score</span>
                </div>
                <div className="score-row">
                  <span className="ui__row-main">
                    sourdough delivery near me
                  </span>
                  <span className="bar">
                    <i style={{ width: "82%" }}></i>
                  </span>
                  <b>82</b>
                </div>
                <div className="score-row">
                  <span className="ui__row-main">
                    custom birthday cake order
                  </span>
                  <span className="bar">
                    <i style={{ width: "74%" }}></i>
                  </span>
                  <b>74</b>
                </div>
                <div className="score-row">
                  <span className="ui__row-main">gluten free bread bakery</span>
                  <span className="bar">
                    <i style={{ width: "61%" }}></i>
                  </span>
                  <b>61</b>
                </div>
                <div className="score-row">
                  <span className="ui__row-main">bakery open sunday</span>
                  <span className="bar">
                    <i style={{ width: "55%" }}></i>
                  </span>
                  <b>55</b>
                </div>
                <div className="score-row">
                  <span className="ui__row-main">how to bake sourdough</span>
                  <span className="bar">
                    <i style={{ width: "31%" }}></i>
                  </span>
                  <b>31</b>
                </div>
              </div>
            </div>
            <div
              className="tabs__panel"
              role="tabpanel"
              id="panel-intent"
              aria-labelledby="tab-intent"
              tabIndex={0}
              hidden
            >
              <div className="ui ui--lift">
                <div className="ui__panel-head">
                  What each search wants <span>Intent</span>
                </div>
                <ul className="ui__rows">
                  <li className="ui__row">
                    <span className="ui__row-main">
                      order sourdough for delivery
                    </span>
                    <span className="intent intent--buy">Ready to buy</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">
                      custom birthday cake order
                    </span>
                    <span className="intent intent--buy">Ready to buy</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">
                      best bakery for wedding cakes
                    </span>
                    <span className="intent intent--buy">Comparing</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">how to bake sourdough</span>
                    <span className="intent intent--learn">Learning</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">
                      what is a sourdough starter
                    </span>
                    <span className="intent intent--learn">Learning</span>
                  </li>
                </ul>
              </div>
            </div>
            <div
              className="tabs__panel"
              role="tabpanel"
              id="panel-gaps"
              aria-labelledby="tab-gaps"
              tabIndex={0}
              hidden
            >
              <div className="ui ui--lift">
                <div className="ui__panel-head">
                  Searches with no page yet <span>3 gaps</span>
                </div>
                <ul className="ui__rows">
                  <li className="ui__row">
                    <span className="dot dot--high"></span>
                    <span className="ui__row-main">
                      sourdough delivery near me
                    </span>
                    <span className="ui__row-meta">No page answers this</span>
                  </li>
                  <li className="ui__row">
                    <span className="dot dot--med"></span>
                    <span className="ui__row-main">
                      gluten free bread bakery
                    </span>
                    <span className="ui__row-meta">Only mentioned on Menu</span>
                  </li>
                  <li className="ui__row">
                    <span className="dot dot--med"></span>
                    <span className="ui__row-main">
                      bakery catering for offices
                    </span>
                    <span className="ui__row-meta">No page answers this</span>
                  </li>
                  <li className="ui__row">
                    <span className="dot dot--ok"></span>
                    <span className="ui__row-main">
                      custom birthday cake order
                    </span>
                    <span className="ui__row-meta">Covered by Cakes</span>
                  </li>
                </ul>
              </div>
            </div>
            <div
              className="tabs__panel"
              role="tabpanel"
              id="panel-plan"
              aria-labelledby="tab-plan"
              tabIndex={0}
              hidden
            >
              <div className="ui ui--lift">
                <div className="ui__bar">
                  <span className="ui__project">
                    Page brief: Sourdough delivery
                  </span>
                  <span className="tag">Draft</span>
                </div>
                <div className="ui__main">
                  <div>
                    <span className="ui__tile-label">Target search</span>
                    <div>
                      <strong>sourdough delivery near me</strong>
                    </div>
                  </div>
                  <div>
                    <span className="ui__tile-label">
                      Questions the page has to answer
                    </span>
                    <ul className="ui__rows">
                      <li className="ui__row check">
                        Which areas do you deliver to?
                      </li>
                      <li className="ui__row check">
                        How early do I need to order?
                      </li>
                      <li className="ui__row check">
                        What does delivery cost?
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="ui__actions">
                  <span className="ui__btn ui__btn--go">
                    Add to content plan
                  </span>
                  <span className="ui__btn">Edit brief</span>
                </div>
              </div>
            </div>
            <p className="ui__caption">Sample project with example data.</p>
          </Tabs>
        </div>
      </section>
      {/* 2. Our approach */}
      <section className="section" aria-labelledby="approach-title">
        <div className="container">
          <div className="section-head section-head--split">
            <div>
              <p className="label">Our approach</p>
              <h2 id="approach-title">
                We rank searches by value, not just volume.
              </h2>
            </div>
            <p className="lead">
              A popular search isn’t always a useful one. Seofonic weighs what a
              search is worth to your business before how often it happens.
            </p>
          </div>
          <div
            className="approach"
            role="table"
            aria-label="How Seofonic compares with most keyword tools"
          >
            <div className="approach__row approach__head" role="row">
              <span role="columnheader">Most tools</span>
              <span role="columnheader">Seofonic</span>
            </div>
            <div className="approach__row" role="row">
              <p className="approach__them" role="cell">
                Sort searches by how often they happen.
              </p>
              <p className="approach__us" role="cell">
                Weighs business relevance first, at 30% of the score.
              </p>
            </div>
            <div className="approach__row" role="row">
              <p className="approach__them" role="cell">
                Treat “how to” and “buy now” searches the same.
              </p>
              <p className="approach__us" role="cell">
                Separates people who want to learn from people ready to buy.
              </p>
            </div>
            <div className="approach__row" role="row">
              <p className="approach__them" role="cell">
                Stop at a list of keywords.
              </p>
              <p className="approach__us" role="cell">
                Turns your pick into a page brief.
              </p>
            </div>
            <div className="approach__row" role="row">
              <p className="approach__them" role="cell">
                Mix up ad competition and ranking difficulty.
              </p>
              <p className="approach__us" role="cell">
                Keeps the two apart, because ad bids don’t show how hard a
                search is to rank for.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* 3. Try the score */}
      <section
        className="section section--alt"
        id="score"
        aria-labelledby="score-title"
      >
        <div className="container">
          <div className="section-head">
            <p className="label">The opportunity score</p>
            <h2 id="score-title">
              Try the scoring model on one of your searches.
            </h2>
            <p className="lead">
              Rate each part from 0 to 100. The score uses the same weights as
              the workspace.
            </p>
          </div>
          <Calculator />
        </div>
      </section>
      {/* 4. Feature grid */}
      <section className="section" aria-labelledby="features-title">
        <div className="container">
          <div className="section-head">
            <p className="label">What’s inside</p>
            <h2 id="features-title">
              Everything you need to pick the right searches.
            </h2>
          </div>
          <div className="feature-grid">
            <div className="feature-cell">
              <h3>Opportunity score.</h3>
              <p>
                Every search gets a score out of 100 from relevance, demand,
                intent, feasibility and gaps. Change the inputs and see the
                score move.
              </p>
            </div>
            <div className="feature-cell">
              <h3>Buyer intent check.</h3>
              <p>
                See whether a search comes from someone researching or someone
                ready to order, and which of your pages should answer it.
              </p>
            </div>
            <div className="feature-cell">
              <h3>Coverage gaps.</h3>
              <p>
                Find the searches none of your pages answer yet, before you
                write a new one.
              </p>
            </div>
            <div className="feature-cell">
              <h3>Page brief.</h3>
              <p>
                Turn a chosen search into a short brief with the questions the
                page has to answer.
              </p>
            </div>
            <div className="feature-cell">
              <h3>
                Live search volumes.{" "}
                <span className="tag tag--soon">Coming soon</span>
              </h3>
              <p>Real monthly search numbers from Google Keyword Planner.</p>
              <p className="feature-cell__note">
                In the trial, you enter your own estimates.
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* 5. Worked example */}
      <section className="section section--alt" aria-labelledby="example-title">
        <div className="container">
          <div className="section-head">
            <p className="label">An example</p>
            <h2 id="example-title">
              Two searches about sourdough. Only one belongs on your order page.
            </h2>
            <p className="lead">
              A bakery could chase both. Seofonic shows which one brings orders
              and where each should live.
            </p>
          </div>
          <div className="example">
            <article className="example__card">
              <span className="intent intent--learn">Learning</span>
              <p className="example__query">“How to bake sourdough”</p>
              <p>
                People want a recipe. They’re unlikely to order today, so this
                belongs in a blog post that builds trust.
              </p>
              <dl>
                <dt>Best page</dt>
                <dd>Recipe or blog post</dd>
                <dt>Priority</dt>
                <dd>Later</dd>
              </dl>
            </article>
            <article className="example__card">
              <span className="intent intent--buy">Ready to buy</span>
              <p className="example__query">“Order sourdough for delivery”</p>
              <p>
                People want bread at their door. This belongs on an order page
                with delivery areas, prices and cut-off times.
              </p>
              <dl>
                <dt>Best page</dt>
                <dd>Order page</dd>
                <dt>Priority</dt>
                <dd>Write first</dd>
              </dl>
            </article>
          </div>
        </div>
      </section>
      {/* 6. Also included */}
      <section className="section section--tight" aria-labelledby="also-title">
        <div className="container">
          <h2 id="also-title" className="visually-hidden">
            Also included
          </h2>
          <p className="label">Also included</p>
          <ul className="also" role="list">
            <li>Add a chosen search to your content calendar</li>
            <li>Turn any search into a task with an owner</li>
            <li>Compare two searches side by side</li>
          </ul>
        </div>
      </section>
      {/* 7. FAQ */}
      <section className="section section--ruled" aria-labelledby="faq-title">
        <div className="container split" style={{ alignItems: "start" }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <p className="label">Questions</p>
            <h2 id="faq-title">About keyword research.</h2>
          </div>
          <Faq items={faqs.keywordResearch} />
        </div>
      </section>
      {/* 8. Closing call to action */}
      <section className="cta-band" aria-labelledby="cta-title">
        <div className="container cta-band__inner">
          <div>
            <h2 id="cta-title">Find the searches worth winning.</h2>
            <p className="lead">
              Score your first searches in the 7-day trial, or start with a free
              check of one page.
            </p>
            <div className="btn-row cta-band__actions">
              <Link className="btn btn--primary" href={routes.workspace}>
                Try keyword research
              </Link>
              <Link className="btn btn--ghost-light" href={routes.audit}>
                Check my website
              </Link>
            </div>
          </div>
          <aside className="note-card" aria-label="About search numbers">
            <p className="note-card__title">Where the numbers come from</p>
            <p>
              In the trial you enter your own estimates. Live numbers from
              Google Keyword Planner are coming soon.
            </p>
          </aside>
        </div>
      </section>
      {/* 9. Related tools */}
      <section
        className="section section--tight"
        aria-labelledby="related-title"
      >
        <div className="container">
          <h2 className="visually-hidden" id="related-title">
            Related tools
          </h2>
          <p className="label">Next in the loop</p>
          <div className="related">
            <Link href={routes.competitorResearch}>
              <small>Choose</small>
              <strong>Competitor research</strong>
              <span>See what competitors answer that you don’t.</span>
            </Link>
            <Link href={routes.contentReview}>
              <small>Write</small>
              <strong>Content review</strong>
              <span>
                Every draft is scored out of 100 and needs 85 to be ready.
              </span>
            </Link>
            <Link href={routes.seoPlanning}>
              <small>Write</small>
              <strong>SEO planning</strong>
              <span>
                Every finding becomes a task with an owner, a date and a status.
              </span>
            </Link>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
