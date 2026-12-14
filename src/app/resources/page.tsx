import type { Metadata } from "next";
import { ogBase } from "@/lib/seo";
import Link from "next/link";
import { SiteShell } from "@/components/site/SiteShell";
import { PageHero, CtaBand } from "@/components/site/PageHero";
import { routes } from "@/components/site/routes";

const title = "A 30-day SEO plan for one service page | Seofonic";
const description =
  "Choose a service, record a search baseline, map customer questions and agree on one measurable edit with your team.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: routes.guide },
  openGraph: {
    ...ogBase,
    title,
    description,
    url: routes.guide,
  },
};

const weeks: {
  time: string;
  title: string;
  work: string;
  record: string;
  action: string;
  href: string;
}[] = [
  {
    time: "Days 1–3",
    title: "Choose a page and a business goal",
    work: "Start with a page that already brings in requests. A cleaning company might choose end-of-tenancy cleaning and count quote requests that match its service area. Record the address, market, language and action you want the visitor to take.",
    record:
      "Save the previous 28 days of search impressions, clicks and qualified requests. If the page is new, record the launch date and leave the baseline blank.",
    action: "Run the page audit",
    href: routes.websiteAudit,
  },
  {
    time: "Days 4–10",
    title: "Map questions to existing pages",
    work: "Group enquiries by what customers are trying to decide. “Does the clean include the oven?” belongs beside the package description. “How do I prepare for an inspection?” may justify a separate checklist.",
    record:
      "Write down the one page that should answer each question. Review similar pages before asking a writer for a new article.",
    action: "Sort customer questions",
    href: "/blog/customer-questions",
  },
  {
    time: "Days 11–20",
    title: "Prepare and approve one change",
    work: "Draft the revised package description. Ask the operations lead to confirm what the base price includes. Link to the preparation checklist at the point where a tenant needs it.",
    record:
      "Keep the earlier wording, the approved edit and the reviewer’s name. Publish in your own site editor and test the quote form on a phone.",
    action: "Review the draft",
    href: routes.contentReview,
  },
  {
    time: "Days 21–30",
    title: "Check the published page and set a review date",
    work: "Confirm that the live page shows the approved version. Record any price changes, promotions or holidays that could affect demand. Watch for broken links and forms straight away.",
    record:
      "Schedule a comparison once you have another full 28 days. If requests are sparse, allow more time. Keep changes in search traffic separate from changes in booking quality.",
    action: "Compare reporting periods",
    href: routes.searchPerformance,
  },
];

const changeLog = [
  "Page address",
  "Decision",
  "Evidence",
  "Reviewer",
  "Publication date",
  "Next review date",
];

export default function GuidePage() {
  return (
    <SiteShell>
      <PageHero
        label="30-day guide"
        title="Plan a month of SEO work on one page."
        actions={[
          { label: "Start with a free audit", href: routes.audit },
          { label: "Try the workspace", href: routes.workspace },
        ]}
      >
        Use this schedule with your own website and reporting tools. By the end
        of the month you’ll have a record of what changed and a date to check
        the result.
      </PageHero>
      <section className="section" aria-labelledby="plan-title">
        <div className="container">
          <div className="section-head">
            <p className="label">The plan</p>
            <h2 id="plan-title">Four stages, one page.</h2>
          </div>
          <ol className="timeline" role="list">
            {weeks.map((week, i) => (
              <li className="timeline__item" key={week.time}>
                <div className="timeline__when">
                  <span className="timeline__num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <span>{week.time}</span>
                </div>
                <div className="timeline__body">
                  <h3>{week.title}</h3>
                  <p>{week.work}</p>
                  <p className="timeline__record">
                    <strong>Write down: </strong>
                    {week.record}
                  </p>
                  <Link className="text-link" href={week.href}>
                    {week.action}
                  </Link>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section section--alt" aria-labelledby="log-title">
        <div className="container split" style={{ alignItems: "start" }}>
          <div>
            <p className="label">For next month</p>
            <h2 id="log-title">Keep a short change log.</h2>
            <p className="lead" style={{ marginTop: "var(--space-5)" }}>
              If you need to reverse an edit, the previous wording should be
              easy to find. Six columns are enough.
            </p>
            <p style={{ marginTop: "var(--space-5)" }}>
              <Link className="text-link" href={routes.seoPlanning}>
                See how SEO planning keeps this for you
              </Link>
            </p>
          </div>
          <div className="ui">
            <div className="ui__panel-head">
              Change log <span>One row per edit</span>
            </div>
            <ul className="ui__rows">
              {changeLog.map((column) => (
                <li className="ui__row check" key={column}>
                  {column}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <CtaBand
        title="Start day one today."
        lead="Run the free audit on the page you’ve chosen, then follow the plan."
        actions={[
          { label: "Check my website", href: routes.audit },
          { label: "Try the workspace", href: routes.workspace },
        ]}
        note={{
          title: "Give it time",
          body: "Search numbers take weeks to settle after a change. Compare equal periods, and count enquiries as well as clicks.",
        }}
      />
    </SiteShell>
  );
}
