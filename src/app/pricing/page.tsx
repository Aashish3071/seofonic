import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { routes } from "@/components/site/routes";
import { UrlForm } from "@/components/site/UrlForm";
import { Faq } from "@/components/site/Faq";
import { faqs } from "@/components/site/faqs";

export const metadata: Metadata = {
  title: "Seofonic pricing: plans and a free 7-day trial",
  description:
    "Proposed Seofonic plans for owners, growing teams and agencies. Try the full workspace free for 7 days, or check any page free.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    ...ogBase,
    title: "Seofonic pricing: plans and a free 7-day trial",
    description:
      "Proposed Seofonic plans for owners, growing teams and agencies. Try the full workspace free for 7 days, or check any page free.",
    url: "/pricing",
  },
};

export default function PricingPage() {
  return (
    <SiteShell>
      <section className="section" aria-labelledby="pricing-title">
        <div className="container">
          <div className="section-head section-head--center">
            <p className="label">Pricing</p>
            <h1 id="pricing-title">
              Plans for one website or a whole client list.
            </h1>
            <p className="lead">
              Every plan starts with a 7-day trial. No card needed.
            </p>
          </div>
          <div className="plans">
            <article className="plan">
              <h2 className="plan__name">Starter</h2>
              <p className="plan__for">
                For an owner reviewing one article a week.
              </p>
              <p className="plan__price">
                <span className="plan__amount">$19</span>
                <span className="plan__period">USD a month</span>
              </p>
              <ul className="plan__list">
                <li>1 website</li>
                <li>
                  Search Console reports, with your approval before publishing
                </li>
                <li>4 articles a month</li>
                <li>Monthly performance report</li>
              </ul>
              <div>
                <Link className="btn btn--secondary" href={routes.workspace}>
                  Start 7-day trial
                </Link>
              </div>
            </article>
            <article className="plan plan--featured">
              <span className="plan__badge tag">Most popular</span>
              <h2 className="plan__name">Growth</h2>
              <p className="plan__for">
                For a team updating older pages alongside new articles.
              </p>
              <p className="plan__price">
                <span className="plan__amount">$39</span>
                <span className="plan__period">USD a month</span>
              </p>
              <ul className="plan__list">
                <li>1 website</li>
                <li>Competitor comparisons and content refreshes</li>
                <li>12 articles a month</li>
                <li>Weekly performance report</li>
              </ul>
              <div>
                <Link className="btn btn--primary" href={routes.workspace}>
                  Start 7-day trial
                </Link>
              </div>
            </article>
            <article className="plan">
              <span className="plan__badge tag tag--soon">Early access</span>
              <h2 className="plan__name">Agency</h2>
              <p className="plan__for">
                For an account team managing several clients.
              </p>
              <p className="plan__price">
                <span className="plan__amount">$99</span>
                <span className="plan__period">USD a month</span>
              </p>
              <ul className="plan__list">
                <li>5 client websites</li>
                <li>Client approval queues</li>
                <li>30 articles a month across clients</li>
                <li>Multi-client reports with team roles</li>
              </ul>
              <div>
                <Link className="btn btn--secondary" href={routes.workspace}>
                  Start 7-day trial
                </Link>
              </div>
            </article>
          </div>
          <div className="free-strip">
            <div>
              <strong>Free website audit</strong>
              <p>
                Score any public page out of 100 across 10 checks. No account
                needed, and it doesn’t start a trial.
              </p>
            </div>
            <Link className="btn btn--secondary" href={routes.audit}>
              Check my website
            </Link>
          </div>
          <p className="notice" role="note">
            Prices and allowances are proposed. Subscriptions aren’t on sale
            yet, so the trial ends on its own after seven days with no charge.
          </p>
        </div>
      </section>
      <section className="section section--alt" aria-labelledby="compare-title">
        <div className="container">
          <div className="section-head">
            <p className="label">Compare plans</p>
            <h2 id="compare-title">What each plan includes.</h2>
          </div>
          <div className="table-wrap">
            <table className="matrix">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="visually-hidden">Feature</span>
                  </th>
                  <th scope="col">Starter</th>
                  <th scope="col">Growth</th>
                  <th scope="col">Agency</th>
                </tr>
              </thead>
              <tbody>
                <tr className="matrix__group">
                  <th colSpan={4} scope="colgroup">
                    Websites
                  </th>
                </tr>
                <tr>
                  <td>Websites</td>
                  <td>1</td>
                  <td>1</td>
                  <td>5</td>
                </tr>
                <tr className="matrix__group">
                  <th colSpan={4} scope="colgroup">
                    Research
                  </th>
                </tr>
                <tr>
                  <td>Competitor comparisons</td>
                  <td>
                    <span className="mark mark--no">
                      <span className="visually-hidden">Not included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                </tr>
                <tr className="matrix__group">
                  <th colSpan={4} scope="colgroup">
                    Write
                  </th>
                </tr>
                <tr>
                  <td>Articles a month</td>
                  <td>4</td>
                  <td>12</td>
                  <td>30 across clients</td>
                </tr>
                <tr>
                  <td>Content refreshes for older pages</td>
                  <td>
                    <span className="mark mark--no">
                      <span className="visually-hidden">Not included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>Approval before publishing</td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                  <td>Client approval queues</td>
                </tr>
                <tr className="matrix__group">
                  <th colSpan={4} scope="colgroup">
                    Measure
                  </th>
                </tr>
                <tr>
                  <td>Search Console reports</td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>Performance report</td>
                  <td>Monthly</td>
                  <td>Weekly</td>
                  <td>Multi-client</td>
                </tr>
                <tr>
                  <td>Team roles</td>
                  <td>
                    <span className="mark mark--no">
                      <span className="visually-hidden">Not included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--no">
                      <span className="visually-hidden">Not included</span>
                    </span>
                  </td>
                  <td>
                    <span className="mark mark--yes">
                      <span className="visually-hidden">Included</span>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {/* Rows mirror the plan lists above. Add rows here as allowances are confirmed. */}
          <p className="compare__note">
            Search Console reports depend on the Search Console connection,
            which is coming soon.
          </p>
        </div>
      </section>
      <section className="section" aria-labelledby="faq-title">
        <div className="container split" style={{ alignItems: "start" }}>
          <div className="section-head" style={{ marginBottom: 0 }}>
            <p className="label">Questions</p>
            <h2 id="faq-title">About plans and the trial.</h2>
          </div>
          <Faq items={faqs.pricing} />
        </div>
      </section>
      <section className="cta-band" aria-labelledby="cta-title">
        <div className="container cta-band__inner">
          <div>
            <h2 id="cta-title">
              Not ready to pick a plan? Start with one page.
            </h2>
            <p className="lead">
              The free audit shows what’s stopping one page from being found,
              with the exact fix for each issue.
            </p>
            <div className="cta-band__actions">
              <UrlForm />
            </div>
          </div>
          <aside className="note-card" aria-label="Before plans go on sale">
            <p className="note-card__title">Plans aren’t on sale yet</p>
            <p>
              Until they are, the website audit and the 7-day trial are free.
            </p>
            <p style={{ marginTop: "var(--space-4)" }}>
              <Link href={routes.workspace}>Start the 7-day trial</Link>
            </p>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
