import type { Metadata } from "next";
import { SITE_URL, jsonLd, ogBase } from "@/lib/seo";
import type { CSSProperties } from "react";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { routes } from "@/components/site/routes";
import { UrlForm } from "@/components/site/UrlForm";
import { IconCheck } from "@/components/site/IconCheck";
import { Faq } from "@/components/site/Faq";
import { faqs } from "@/components/site/faqs";

export const metadata: Metadata = {
  title: "Seofonic: AI SEO for small businesses",
  description:
    "Seofonic checks your pages, picks the searches worth winning and shows whether AI answers mention your business. Then it drafts the fixes for you to approve.",
  alternates: { canonical: "/" },
  openGraph: {
    ...ogBase,
    title: "Seofonic: AI SEO for small businesses",
    description:
      "Seofonic checks your pages, picks the searches worth winning and shows whether AI answers mention your business. Then it drafts the fixes for you to approve.",
    url: "/",
  },
};

// What Seofonic is, for search engines and AI answers. The only offer listed
// is the free one, because paid plans aren't on sale yet.
const softwareApplication = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Seofonic",
  url: `${SITE_URL}/`,
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "SEO software",
  operatingSystem: "Web browser",
  description:
    "An AI SEO workspace that audits public pages, scores which searches to target, reviews drafts before publishing and checks whether AI answers mention a business.",
  publisher: { "@id": `${SITE_URL}/#organization` },
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    description:
      "Free website audit and a 7-day trial of the workspace. No card needed.",
  },
};

export default function HomePage() {
  return (
    <SiteShell>
      {/* 1. Hero */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div>
            <p className="label">AI SEO for small businesses</p>
            <h1 id="hero-title">
              See why customers can’t find you.{" "}
              <span className="hero__line2">
                Then fix what’s stopping them.
              </span>
            </h1>
            <p className="hero__sub">
              Seofonic checks your pages, picks the searches worth winning and
              shows whether AI answers mention your business. Then it drafts the
              fixes for you to approve.
            </p>
            <div className="hero__form">
              <UrlForm />
            </div>
            <p className="hero__alt">
              Want to see everything first?{" "}
              <Link href={routes.workspace}>Try the workspace for 7 days</Link>
            </p>
            <ul className="hero__checks" role="list">
              <li>
                <IconCheck /> Free page audit, scored out of 100
              </li>
              <li>
                <IconCheck /> Built for Google Search and AI answers
              </li>
              <li>
                <IconCheck /> You approve every change
              </li>
            </ul>
          </div>
          <figure>
            <div
              className="ui ui--lift"
              role="img"
              aria-label="The Seofonic workspace overview for a sample bakery, showing a page health score of 86 out of 100, the issues to fix first and the best search opportunities."
            >
              <div className="ui__bar">
                <span className="ui__project">
                  <span className="ui__favicon">E</span> Ember Street Bakery
                </span>
                <span className="tag">Sample project</span>
                <span className="ui__avatar">ES</span>
              </div>
              <div className="ui__body ui__body--side">
                <div className="ui__side">
                  <ul>
                    <li aria-current="page">Overview</li>
                    <li>Audit</li>
                    <li>Keywords</li>
                    <li>Competitors</li>
                    <li>Content</li>
                    <li>Tasks</li>
                    <li>Reports</li>
                  </ul>
                </div>
                <div className="ui__main">
                  <div className="ui__title">
                    <strong>Overview</strong>
                    <span>Checked today</span>
                  </div>
                  <div className="ui__tiles">
                    <div className="ui__tile">
                      <div className="ui__tile-label">Page health</div>
                      <div className="ui__tile-value">
                        86<small>/100</small>
                      </div>
                    </div>
                    <div className="ui__tile">
                      <div className="ui__tile-label">Searches tracked</div>
                      <div className="ui__tile-value">24</div>
                    </div>
                    <div className="ui__tile">
                      <div className="ui__tile-label">Waiting for you</div>
                      <div className="ui__tile-value">2</div>
                    </div>
                  </div>
                  <div className="ui__cols">
                    <div className="ui__panel">
                      <div className="ui__panel-head">
                        Fix first <span>3 of 9</span>
                      </div>
                      <ul className="ui__rows">
                        <li className="ui__row">
                          <span className="dot dot--high"></span>
                          <span className="ui__row-main">
                            Add a canonical tag to the delivery page
                          </span>
                        </li>
                        <li className="ui__row">
                          <span className="dot dot--med"></span>
                          <span className="ui__row-main">
                            Describe 6 images on the menu page
                          </span>
                        </li>
                        <li className="ui__row">
                          <span className="dot dot--med"></span>
                          <span className="ui__row-main">
                            Add opening hours to Contact
                          </span>
                        </li>
                      </ul>
                    </div>
                    <div className="ui__panel">
                      <div className="ui__panel-head">
                        Best opportunities <span>Score</span>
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
                        <span className="ui__row-main">
                          gluten free bread bakery
                        </span>
                        <span className="bar">
                          <i style={{ width: "61%" }}></i>
                        </span>
                        <b>61</b>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <figcaption className="ui__caption">
              Sample project with example data.
            </figcaption>
          </figure>
        </div>
      </section>
      {/* 2. Data sources (in place of a logo wall until there are customers to name) */}
      <section
        className="section section--tight section--ruled"
        aria-labelledby="sources-title"
      >
        <div className="container sources">
          <h2 className="sources__title" id="sources-title">
            Built on data you already trust
          </h2>
          <ul className="sources__list" role="list">
            <li className="sources__item">
              <span className="sources__name">
                <span className="sources__icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 12l3.5-4 3 2.5L14 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                Google Search Console
              </span>
              <span className="sources__note">
                Clicks and searches for your pages
              </span>
              <span>
                <span className="tag tag--soon">Coming soon</span>
              </span>
            </li>
            <li className="sources__item">
              <span className="sources__name">
                <span className="sources__icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <circle
                      cx="7"
                      cy="7"
                      r="4.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M10.5 10.5L14 14"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                Google Keyword Planner
              </span>
              <span className="sources__note">Monthly search numbers</span>
              <span>
                <span className="tag tag--soon">Coming soon</span>
              </span>
            </li>
            <li className="sources__item">
              <span className="sources__name">
                <span className="sources__icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <rect
                      x="2.5"
                      y="2.5"
                      width="11"
                      height="11"
                      rx="2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M5 6h6M5 8.5h6M5 11h3.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                Your website
              </span>
              <span className="sources__note">Send approved articles</span>
              <span>
                <span className="tag tag--live">Live</span>
              </span>
            </li>
            <li className="sources__item">
              <span className="sources__name">
                <span className="sources__icon">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    aria-hidden="true"
                  >
                    <circle
                      cx="8"
                      cy="8"
                      r="5.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M2.5 8h11M8 2.5c1.6 1.6 2.4 3.4 2.4 5.5S9.6 11.9 8 13.5C6.4 11.9 5.6 10.1 5.6 8S6.4 4.1 8 2.5z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                    />
                  </svg>
                </span>
                Public page audit
              </span>
              <span className="sources__note">Any page, no account needed</span>
              <span>
                <span className="tag tag--live">Live</span>
              </span>
            </li>
          </ul>
        </div>
      </section>
      {/* 3. Positioning */}
      <section
        className="section section--alt"
        aria-labelledby="position-title"
      >
        <div className="container split">
          <div className="position">
            <p className="label">More than an audit</p>
            <h2 id="position-title">
              A report tells you what’s wrong. Seofonic helps you fix it.
            </h2>
            <p
              className="position__text"
              style={{ marginTop: "var(--space-6)" }}
            >
              Most SEO tools hand you a list of errors and stop there. Seofonic
              turns each finding into a task, drafts the change and checks
              whether it worked. We call it the Seofonic loop.
            </p>
            <p className="framework">
              Check. Choose. Write. <span>Measure.</span>
            </p>
          </div>
          <figure>
            <svg
              className="loop"
              viewBox="0 0 440 440"
              role="img"
              aria-labelledby="loop-title"
            >
              <title id="loop-title">
                The Seofonic loop: check your pages, choose the searches to win,
                write the fix, measure what changed, then repeat.
              </title>
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path className="loop__head" d="M1 1l7 4-7 4" />
                </marker>
              </defs>
              <circle
                className="loop__ring"
                cx="220"
                cy="220"
                r="150"
                strokeDasharray="2 6"
              />
              <path
                className="loop__arc"
                d="M251.2 73.3A150 150 0 0 1 366.7 188.8"
                markerEnd="url(#arrow)"
              />
              <path
                className="loop__arc"
                d="M366.7 251.2A150 150 0 0 1 251.2 366.7"
                markerEnd="url(#arrow)"
              />
              <path
                className="loop__arc"
                d="M188.8 366.7A150 150 0 0 1 73.3 251.2"
                markerEnd="url(#arrow)"
              />
              <path
                className="loop__arc"
                d="M73.3 188.8A150 150 0 0 1 188.8 73.3"
                markerEnd="url(#arrow)"
              />
              <circle
                className="loop__node loop__node--on"
                cx="220"
                cy="70"
                r="22"
              />
              <text className="loop__num" x="220" y="75.5" textAnchor="middle">
                1
              </text>
              <text className="loop__word" x="220" y="124" textAnchor="middle">
                Check
              </text>
              <text className="loop__sub" x="220" y="143" textAnchor="middle">
                your pages
              </text>
              <circle
                className="loop__node loop__node--on"
                cx="370"
                cy="220"
                r="22"
              />
              <text className="loop__num" x="370" y="225.5" textAnchor="middle">
                2
              </text>
              <text className="loop__word" x="332" y="216" textAnchor="end">
                Choose
              </text>
              <text className="loop__sub" x="332" y="235" textAnchor="end">
                what to win
              </text>
              <circle
                className="loop__node loop__node--on"
                cx="220"
                cy="370"
                r="22"
              />
              <text className="loop__num" x="220" y="375.5" textAnchor="middle">
                3
              </text>
              <text className="loop__word" x="220" y="306" textAnchor="middle">
                Write
              </text>
              <text className="loop__sub" x="220" y="325" textAnchor="middle">
                the fix
              </text>
              <circle
                className="loop__node loop__node--on"
                cx="70"
                cy="220"
                r="22"
              />
              <text className="loop__num" x="70" y="225.5" textAnchor="middle">
                4
              </text>
              <text className="loop__word" x="108" y="216">
                Measure
              </text>
              <text className="loop__sub" x="108" y="235">
                what changed
              </text>
            </svg>
          </figure>
        </div>
      </section>
      {/* 4. How it works */}
      <section
        className="section"
        id="how-it-works"
        aria-labelledby="how-title"
      >
        <div className="container">
          <div className="section-head section-head--split">
            <div>
              <p className="label">How it works</p>
              <h2 id="how-title">Four steps, in the same order every month.</h2>
            </div>
            <p className="lead">
              Start with a free check of one page. Each step hands the next one
              something to work on, so nothing gets lost between reports.
            </p>
          </div>
          <nav className="steps-nav" aria-label="Steps">
            <a href="#check">1 Check</a>
            <a href="#choose">2 Choose</a>
            <a href="#write">3 Write</a>
            <a href="#measure">4 Measure</a>
          </nav>
          {/* Step 1 */}
          <article className="step" id="check" aria-labelledby="check-title">
            <div>
              <div className="step__head">
                <span className="step__num">1</span>
                <span className="step__name">Check</span>
              </div>
              <h3 className="step__title" id="check-title">
                See where you stand.
              </h3>
              <div className="feature">
                <h4>
                  Audit any page in seconds.{" "}
                  <span className="tag tag--live">Free</span>
                </h4>
                <p>
                  Paste an address and get a score out of 100 covering titles,
                  headings, mobile setup, image descriptions and structured
                  data. Each issue comes with the exact fix.
                </p>
              </div>
              <div className="feature">
                <h4>
                  See if AI answers mention you.{" "}
                  <span className="tag tag--brand">In the trial</span>
                </h4>
                <p>
                  Check which businesses an AI answer recommends and which sites
                  it links to, so you know whether you or a directory gets the
                  credit.
                </p>
              </div>
              <Link className="text-link" href={routes.websiteAudit}>
                Learn more about the website audit
              </Link>
            </div>
            <figure className="step__visual">
              <div
                className="ui"
                role="img"
                aria-label="A sample audit result: 86 out of 100, with scores for titles and headings, mobile setup, image descriptions and structured data."
              >
                <div className="ui__summary">
                  <div
                    className="ring ring--lg"
                    style={{ "--v": "86" } as CSSProperties}
                  >
                    <span>86</span>
                  </div>
                  <div>
                    <strong>Good, with 4 fixes to make</strong>
                    <p className="ui__url">
                      emberstreet.example/sourdough-delivery
                    </p>
                  </div>
                </div>
                <div className="score-row">
                  <span>Titles and headings</span>
                  <span className="bar">
                    <i style={{ width: "92%" }}></i>
                  </span>
                  <b>92</b>
                </div>
                <div className="score-row">
                  <span>Mobile setup</span>
                  <span className="bar">
                    <i style={{ width: "100%" }}></i>
                  </span>
                  <b>100</b>
                </div>
                <div className="score-row">
                  <span>Image descriptions</span>
                  <span className="bar bar--accent">
                    <i style={{ width: "64%" }}></i>
                  </span>
                  <b>64</b>
                </div>
                <div className="score-row">
                  <span>Structured data</span>
                  <span className="bar bar--accent">
                    <i style={{ width: "50%" }}></i>
                  </span>
                  <b>50</b>
                </div>
                <div className="ui__actions">
                  <span className="ui__btn ui__btn--go">Show the fixes</span>
                  <span className="ui__btn">Download report</span>
                </div>
              </div>
              <figcaption className="ui__caption">
                Sample audit with example data.
              </figcaption>
            </figure>
          </article>
          {/* Step 2 */}
          <article className="step" id="choose" aria-labelledby="choose-title">
            <div>
              <div className="step__head">
                <span className="step__num">2</span>
                <span className="step__name">Choose</span>
              </div>
              <h3 className="step__title" id="choose-title">
                Know which searches to win first.
              </h3>
              <div className="feature">
                <h4>Score every search by what it’s worth to you.</h4>
                <p>
                  Each search gets an opportunity score: 30% business relevance,
                  20% each for demand, buyer intent and how easy it is to rank,
                  and 10% for gaps in your current pages.
                </p>
              </div>
              <div className="feature">
                <h4>Spot what competitors cover and you don’t.</h4>
                <p>
                  Compare your pages with a competitor’s and see the topics
                  customers search for that you haven’t answered yet.
                </p>
              </div>
              <Link className="text-link" href={routes.keywordResearch}>
                Learn more about keyword research
              </Link>
            </div>
            <figure className="step__visual">
              <div
                className="ui"
                role="img"
                aria-label="A sample opportunity score of 82 for the search sourdough delivery near me, broken into relevance, demand, intent, feasibility and gap."
              >
                <div className="ui__summary">
                  <div
                    className="ring"
                    style={{ "--v": "82" } as CSSProperties}
                  >
                    <span>82</span>
                  </div>
                  <div>
                    <strong>sourdough delivery near me</strong>
                    <p>
                      Strong opportunity. Ready-to-buy searches, and no page
                      answers it yet.
                    </p>
                  </div>
                </div>
                <div className="score-row">
                  <span>
                    Business relevance <small>/30</small>
                  </span>
                  <span className="bar">
                    <i style={{ width: "90%" }}></i>
                  </span>
                  <b>27</b>
                </div>
                <div className="score-row">
                  <span>
                    Demand <small>/20</small>
                  </span>
                  <span className="bar">
                    <i style={{ width: "70%" }}></i>
                  </span>
                  <b>14</b>
                </div>
                <div className="score-row">
                  <span>
                    Buyer intent <small>/20</small>
                  </span>
                  <span className="bar">
                    <i style={{ width: "90%" }}></i>
                  </span>
                  <b>18</b>
                </div>
                <div className="score-row">
                  <span>
                    Ease of ranking <small>/20</small>
                  </span>
                  <span className="bar">
                    <i style={{ width: "75%" }}></i>
                  </span>
                  <b>15</b>
                </div>
                <div className="score-row">
                  <span>
                    Gap in your pages <small>/10</small>
                  </span>
                  <span className="bar">
                    <i style={{ width: "80%" }}></i>
                  </span>
                  <b>8</b>
                </div>
              </div>
              <figcaption className="ui__caption">
                Sample score with example data.
              </figcaption>
            </figure>
          </article>
          {/* Step 3 */}
          <article className="step" id="write" aria-labelledby="write-title">
            <div>
              <div className="step__head">
                <span className="step__num">3</span>
                <span className="step__name">Write</span>
              </div>
              <h3 className="step__title" id="write-title">
                Turn findings into pages people trust.
              </h3>
              <div className="feature">
                <h4>Drafts that pass a real review.</h4>
                <p>
                  Every draft is scored out of 100 on relevance, readability
                  and on-page SEO, and a person checks evidence, intent and
                  originality. It needs 85 points and no blocking issues before
                  it’s ready.
                </p>
              </div>
              <div className="feature">
                <h4>Nothing goes live without your yes.</h4>
                <p>
                  Approve an article and Seofonic sends it to your site:
                  straight to WordPress, Webflow, Shopify or Ghost, or by
                  webhook for any other site. Or post it yourself, and Seofonic
                  checks the page is live.
                </p>
              </div>
              <Link className="text-link" href={routes.contentReview}>
                Learn more about content review
              </Link>
            </div>
            <figure className="step__visual">
              <div
                className="ui"
                role="img"
                aria-label="A sample draft review scoring 88 out of 100, marked ready for review, with approve and request changes buttons."
              >
                <div className="ui__bar">
                  <span className="ui__project">
                    Sourdough delivery page, draft 2
                  </span>
                  <span className="tag tag--live">Ready for review</span>
                </div>
                <div className="ui__summary">
                  <div
                    className="ring"
                    style={{ "--v": "88" } as CSSProperties}
                  >
                    <span>88</span>
                  </div>
                  <div>
                    <strong>Passes the 85-point bar</strong>
                    <p>No blocking issues found.</p>
                  </div>
                </div>
                <div className="score-row">
                  <span>Evidence</span>
                  <span className="bar">
                    <i style={{ width: "90%" }}></i>
                  </span>
                  <b>90</b>
                </div>
                <div className="score-row">
                  <span>Answers the search</span>
                  <span className="bar">
                    <i style={{ width: "94%" }}></i>
                  </span>
                  <b>94</b>
                </div>
                <div className="score-row">
                  <span>Readability</span>
                  <span className="bar">
                    <i style={{ width: "84%" }}></i>
                  </span>
                  <b>84</b>
                </div>
                <ul className="ui__rows">
                  <li className="ui__row check">
                    Sources cited for every claim
                  </li>
                  <li className="ui__row check">Longer than 300 words</li>
                </ul>
                <div className="ui__actions">
                  <span className="ui__btn ui__btn--go">Approve</span>
                  <span className="ui__btn">Request changes</span>
                </div>
              </div>
              <figcaption className="ui__caption">
                Sample review with example data.
              </figcaption>
            </figure>
          </article>
          {/* Step 4 */}
          <article
            className="step"
            id="measure"
            aria-labelledby="measure-title"
          >
            <div>
              <div className="step__head">
                <span className="step__num">4</span>
                <span className="step__name">Measure</span>
              </div>
              <h3 className="step__title" id="measure-title">
                See what changed.
              </h3>
              <div className="feature">
                <h4>
                  Track the results of every fix.{" "}
                  <span className="tag tag--soon">Coming soon</span>
                </h4>
                <p>
                  Connect Google Search Console to see clicks and searches for
                  each page you changed, in a monthly or weekly report.
                </p>
              </div>
              <div className="feature">
                <h4>Keep a clear list of what’s next.</h4>
                <p>
                  Every finding becomes a task with an owner and a status, so
                  nothing gets lost between reports.
                </p>
              </div>
              <Link className="text-link" href={routes.searchPerformance}>
                Learn more about search performance
              </Link>
            </div>
            <figure className="step__visual">
              <div
                className="ui"
                role="img"
                aria-label="A sample task list with four tasks and their status, above a search performance chart that is coming soon."
              >
                <div className="ui__panel-head">
                  Tasks <span>4 open this month</span>
                </div>
                <ul className="ui__rows">
                  <li className="ui__row">
                    <span className="ui__row-main">
                      Add a canonical tag to the delivery page
                    </span>
                    <span className="status status--done">Done</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">
                      Rewrite the sourdough delivery page
                    </span>
                    <span className="status status--review">In review</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">
                      Describe 6 images on the menu page
                    </span>
                    <span className="status">To do</span>
                  </li>
                  <li className="ui__row">
                    <span className="ui__row-main">
                      Add opening hours to Contact
                    </span>
                    <span className="status">To do</span>
                  </li>
                </ul>
                <div
                  className="ui__panel-head"
                  style={{ borderTop: "1px solid var(--ui-line)" }}
                >
                  Clicks from Google <span>Last 28 days</span>
                </div>
                <div className="ghost-chart">
                  <svg
                    viewBox="0 0 300 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M0 80 C40 76 60 70 90 72 S150 58 180 52 240 40 300 30" />
                  </svg>
                  <span className="tag tag--soon">Coming soon</span>
                </div>
              </div>
              <figcaption className="ui__caption">
                Sample tasks with example data.
              </figcaption>
            </figure>
          </article>
        </div>
      </section>
      {/* 5. Figures */}
      <section
        className="section section--alt section--tight"
        aria-label="Seofonic in numbers"
      >
        <div className="container">
          <div className="figures">
            <div className="figure">
              <p className="figure__value">14</p>
              <p className="figure__caption">
                checks behind every page’s score out of 100
              </p>
            </div>
            <div className="figure">
              <p className="figure__value">85</p>
              <p className="figure__caption">
                points a draft needs before it’s ready to publish
              </p>
            </div>
            <div className="figure">
              <p className="figure__value">
                7<small>days</small>
              </p>
              <p className="figure__caption">
                to try the full workspace, no card needed
              </p>
            </div>
          </div>
        </div>
      </section>
      {/* 6. Why Seofonic */}
      <section className="section" aria-labelledby="why-title">
        <div className="container">
          <div className="section-head">
            <p className="label">Why Seofonic</p>
            <h2 id="why-title">
              SEO tools ignore AI answers. AI trackers ignore your pages.
              Seofonic looks at both.
            </h2>
          </div>
          {/* TODO before launch: check each "Typical" column against two or three named products. */}
          <div className="table-wrap">
            <table className="compare">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="visually-hidden">What it does</span>
                  </th>
                  <th scope="col">Typical SEO suite</th>
                  <th scope="col">Typical AI tracker</th>
                  <th scope="col" className="is-us">
                    Seofonic
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Checks your pages for search problems</th>
                  <td>
                    <span className="mark mark--yes">Yes</span>
                  </td>
                  <td>
                    <span className="mark mark--no">No</span>
                  </td>
                  <td className="is-us">
                    <span className="mark mark--yes">Yes</span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Shows whether AI answers mention you</th>
                  <td>
                    <span className="mark mark--no">No</span>
                  </td>
                  <td>
                    <span className="mark mark--yes">Yes</span>
                  </td>
                  <td className="is-us">
                    <span className="mark mark--yes">Yes</span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Picks which searches to target</th>
                  <td>
                    <span className="mark mark--yes">Yes</span>
                  </td>
                  <td>
                    <span className="mark mark--no">No</span>
                  </td>
                  <td className="is-us">
                    <span className="mark mark--yes">Yes</span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Drafts the fix for you</th>
                  <td>
                    <span className="mark mark--some">Rarely</span>
                  </td>
                  <td>
                    <span className="mark mark--no">No</span>
                  </td>
                  <td className="is-us">
                    <span className="mark mark--yes">Yes</span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Asks your approval before publishing</th>
                  <td>
                    <span className="mark mark--some">Not applicable</span>
                  </td>
                  <td>
                    <span className="mark mark--some">Not applicable</span>
                  </td>
                  <td className="is-us">
                    <span className="mark mark--yes">By default</span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">Built for a small business budget</th>
                  <td>
                    <span className="mark mark--some">Rarely</span>
                  </td>
                  <td>
                    <span className="mark mark--some">Rarely</span>
                  </td>
                  <td className="is-us">
                    <span className="mark mark--yes">From $19 a month</span>
                    <span className="tag">Proposed</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="compare__note">
            Based on what tools in each group usually offer. Individual products
            vary.
          </p>
          <div className="btn-row" style={{ marginTop: "var(--space-8)" }}>
            <Link className="btn btn--primary" href={routes.audit}>
              Check my website
            </Link>
          </div>
        </div>
      </section>
      {/* 7. Who it's for */}
      <section
        className="section section--alt"
        id="who"
        aria-labelledby="who-title"
      >
        <div className="container">
          <div className="section-head section-head--split">
            <div>
              <p className="label">Who it’s for</p>
              <h2 id="who-title">One workspace. Different jobs.</h2>
            </div>
            <p className="lead">
              Owners, marketers, agencies and specialists use the same four
              steps. What changes is how much of the work they hand over.
            </p>
          </div>
          <div className="grid grid--4">
            <article className="card">
              <span className="card__icon">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path
                    d="M3 9l7-5.5L17 9v7.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M8 17.5v-5h4v5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3>Business owners</h3>
              <p>
                Find out why your service pages get visits but few enquiries,
                and fix the details customers look for.
              </p>
              <div className="card__tags">
                <span className="tag">Free audit</span>
                <span className="tag">From $19 a month</span>
              </div>
              <div className="card__foot">
                <Link className="text-link" href={routes.smallBusinesses}>
                  Check my website
                </Link>
              </div>
            </article>
            <article className="card">
              <span className="card__icon">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path
                    d="M4 4h12v9H8l-4 3.5z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3>Marketing teams</h3>
              <p>
                Turn a sales question into a page brief, with a reviewer and an
                approval step built in.
              </p>
              <div className="card__tags">
                <span className="tag">Content review</span>
                <span className="tag">Approval queue</span>
              </div>
              <div className="card__foot">
                <Link className="text-link" href={routes.marketingTeams}>
                  Try the workspace
                </Link>
              </div>
            </article>
            <article className="card">
              <span className="card__icon">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <rect
                    x="2.5"
                    y="5.5"
                    width="15"
                    height="11"
                    rx="1.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M7 5.5V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
              </span>
              <h3>Agencies</h3>
              <p>
                Bring each client a proposed change, the evidence behind it and
                a way to measure it.
              </p>
              <div className="card__tags">
                <span className="tag">5 client sites</span>
                <span className="tag tag--soon">Early access</span>
              </div>
              <div className="card__foot">
                <Link className="text-link" href={routes.agencies}>
                  See how agencies use it
                </Link>
              </div>
            </article>
            <article className="card">
              <span className="card__icon">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <circle
                    cx="9"
                    cy="9"
                    r="5.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M13 13l4 4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <h3>SEO specialists</h3>
              <p>
                Score searches, find gaps between pages and check which sources
                AI answers use.
              </p>
              <div className="card__tags">
                <span className="tag">Opportunity score</span>
                <span className="tag">AI SEO</span>
              </div>
              <div className="card__foot">
                <Link className="text-link" href={routes.seoSpecialists}>
                  Try the workspace
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>
      {/* 8. Your data, your call */}
      <section className="section" aria-labelledby="trust-title">
        <div className="container">
          <div className="section-head">
            <p className="label">Your data, your call</p>
            <h2 id="trust-title">You stay in charge of your site.</h2>
          </div>
          <div className="principles">
            <div className="principle">
              <h3>We read public pages only.</h3>
              <p>
                Seofonic looks at what anyone can see on your site, unless you
                choose to connect an account.
              </p>
            </div>
            <div className="principle">
              <h3>Nothing publishes without your approval.</h3>
              <p>
                Articles wait until you say yes. Automatic publishing stays off
                unless you turn it on.
              </p>
            </div>
            <div className="principle">
              <h3>You can disconnect at any time.</h3>
              <p>
                Remove a connection whenever you like, and your data leaves with
                you.
              </p>
            </div>
          </div>
          <div className="integrations">
            <span className="integrations__label">Connections</span>
            <span className="integrations__item">
              Google Search Console{" "}
              <span className="tag tag--soon">Coming soon</span>
            </span>
            <span className="integrations__item">
              Google Keyword Planner{" "}
              <span className="tag tag--soon">Coming soon</span>
            </span>
            <span className="integrations__item">
              Publishing to your website{" "}
              <span className="tag tag--live">Live</span>
            </span>
          </div>
        </div>
      </section>
      {/* 9. FAQ */}
      <section className="section section--alt" aria-labelledby="faq-title">
        <div className="container split" style={{ alignItems: "start" }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <p className="label">Questions</p>
            <h2 id="faq-title">What people ask before they start.</h2>
          </div>
          <Faq items={faqs.home} />
        </div>
      </section>
      {/* 10. Closing call to action */}
      <section className="cta-band" aria-labelledby="cta-title">
        <div className="container cta-band__inner">
          <div>
            <h2 id="cta-title">
              Customers are asking search engines and AI. Make sure they find
              you.
            </h2>
            <p className="lead">
              Check one page free, or try the whole workspace for 7 days.
            </p>
            <div className="cta-band__actions">
              <UrlForm />
            </div>
          </div>
          <aside className="note-card" aria-label="Early access">
            <p className="note-card__title">Built with our first users</p>
            <p>
              We’re building Seofonic with our first users. Try it, tell us
              what’s missing, and help decide what we build next.
            </p>
            <p style={{ marginTop: "var(--space-4)" }}>
              <Link href={routes.workspace}>Start the 7-day trial</Link>
            </p>
          </aside>
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(softwareApplication) }}
      />
    </SiteShell>
  );
}
