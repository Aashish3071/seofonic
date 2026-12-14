import Link from "next/link";
import { SiteShell } from "./SiteShell";
import { Faq } from "./Faq";
import { MockPanel } from "./Mocks";
import { routes } from "./routes";
import type { FaqItem } from "./faqs";

type PlanKey = "starter" | "growth" | "agency";

/** The same proposed plans as the pricing page. */
const plans: Record<
  PlanKey,
  { name: string; price: string; list: string[]; early?: boolean }
> = {
  starter: {
    name: "Starter",
    price: "$19",
    list: ["1 website", "4 articles a month", "Monthly performance report"],
  },
  growth: {
    name: "Growth",
    price: "$39",
    list: [
      "1 website",
      "12 articles a month",
      "Competitor comparisons",
      "Weekly performance report",
    ],
  },
  agency: {
    name: "Agency",
    price: "$99",
    list: [
      "5 client websites",
      "Client approval queues",
      "Reports with team roles",
    ],
    early: true,
  },
};

const stepNames = ["Check", "Choose", "Write", "Measure"] as const;

export type AudienceContent = {
  label: string;
  title: string;
  sub: string;
  brief: { caption: string; rows: [string, string][] };
  pains: [string, string][];
  /** One sentence for each of check, choose, write and measure. */
  help: { line: string; href: string; tool: string; soon?: boolean }[];
  example: {
    title: string;
    body: string;
    tip: string;
    steps: string;
    path: { title: string; body: string; tool: string; href: string }[];
  };
  plan: { key: PlanKey; why: string };
  faq: { title: string; items: FaqItem[] };
  cta: { title: string; lead: string; note: { title: string; body: string } };
};

/** Shared layout for the "Who it's for" pages. */
export function AudiencePage({ content: c }: { content: AudienceContent }) {
  const plan = plans[c.plan.key];
  return (
    <SiteShell>
      <section className="hero hero--feature" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div>
            <p className="label">{c.label}</p>
            <h1 id="hero-title">{c.title}</h1>
            <p className="hero__sub">{c.sub}</p>
            <div className="btn-row" style={{ marginTop: "var(--space-8)" }}>
              <Link className="btn btn--primary" href={routes.audit}>
                Check my website
              </Link>
              <Link className="btn btn--ghost-light" href={routes.workspace}>
                Try the workspace
              </Link>
            </div>
          </div>
          <div className="hero__tabs">
            <MockPanel
              title={c.brief.caption}
              rows={[]}
              footer={
                <dl className="brief">
                  {c.brief.rows.map(([term, detail]) => (
                    <div key={term}>
                      <dt>{term}</dt>
                      <dd>{detail}</dd>
                    </div>
                  ))}
                </dl>
              }
              caption="Sample data, made up."
            />
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="pains-title">
        <div className="container">
          <div className="section-head">
            <p className="label">Sound familiar?</p>
            <h2 id="pains-title">The problems we hear most.</h2>
          </div>
          <div className="grid grid--3">
            {c.pains.map(([title, body]) => (
              <article className="card pain" key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="help-title">
        <div className="container">
          <div className="section-head">
            <p className="label">How Seofonic helps</p>
            <h2 id="help-title">Four steps, every week.</h2>
          </div>
          <ol className="how" role="list">
            {c.help.map((step, i) => (
              <li key={stepNames[i]}>
                <span className="how__num" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>
                  {stepNames[i]}
                  {step.soon && (
                    <>
                      {" "}
                      <span className="tag tag--soon">Coming soon</span>
                    </>
                  )}
                </h3>
                <p>{step.line}</p>
                <Link className="text-link" href={step.href}>
                  {step.tool}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section" aria-labelledby="example-title">
        <div className="container split" style={{ alignItems: "start" }}>
          <div>
            <p className="label">An example</p>
            <h2 id="example-title">{c.example.title}</h2>
            <p className="lead" style={{ marginTop: "var(--space-5)" }}>
              {c.example.body}
            </p>
            <p className="muted-copy">{c.example.tip}</p>
          </div>
          <div>
            <h3 className="path__title">{c.example.steps}</h3>
            <ol className="path" role="list">
              {c.example.path.map((step) => (
                <li key={step.title}>
                  <Link href={step.href}>
                    <strong>{step.title}</strong>
                    <span>{step.body}</span>
                    <small>{step.tool}</small>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="plan-title">
        <div className="container split" style={{ alignItems: "center" }}>
          <div>
            <p className="label">Recommended plan</p>
            <h2 id="plan-title">Start with {plan.name}.</h2>
            <p className="lead" style={{ marginTop: "var(--space-5)" }}>
              {c.plan.why}
            </p>
            <p style={{ marginTop: "var(--space-5)" }}>
              <Link className="text-link" href={routes.pricing}>
                Compare all plans
              </Link>
            </p>
          </div>
          <article className={`plan${plan.early ? "" : " plan--featured"}`}>
            {plan.early && (
              <span className="plan__badge tag tag--soon">Early access</span>
            )}
            <h3 className="plan__name">{plan.name}</h3>
            <p className="plan__price">
              <span className="plan__amount">{plan.price}</span>
              <span className="plan__period">USD a month</span>
            </p>
            <ul className="plan__list">
              {plan.list.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div>
              <Link className="btn btn--primary" href={routes.workspace}>
                Start 7-day trial
              </Link>
            </div>
            <p className="plan__fine">Proposed price. Not on sale.</p>
          </article>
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
              <Link className="btn btn--primary" href={routes.audit}>
                Check my website
              </Link>
              <Link className="btn btn--ghost-light" href={routes.workspace}>
                Try the workspace
              </Link>
            </div>
          </div>
          <aside className="note-card" aria-label={c.cta.note.title}>
            <p className="note-card__title">{c.cta.note.title}</p>
            <p>{c.cta.note.body}</p>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
