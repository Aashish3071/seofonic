import Link from "next/link";
import { SiteFrame, Intro } from "@/components/CustomerSite";
export const metadata = {
  title: "A 30-day SEO plan for one service page | Seofonic",
  description:
    "Choose a service, record a search baseline, map customer questions and agree on one measurable edit with your team.",
};
const weeks = [
  [
    "Days 1–3",
    "Choose a page and a business goal",
    "Start with a page that already brings in requests. A cleaning company might choose end-of-tenancy cleaning and count quote requests that match its service area. Record the address, market, language and action you want the visitor to take.",
    "Save the previous 28 days of search impressions, clicks and qualified requests. If the page is new, record the launch date and leave the baseline blank.",
    "Run the page audit",
    "website-health",
  ],
  [
    "Days 4–10",
    "Map questions to existing pages",
    "Group enquiries by what customers are trying to decide. “Does the clean include the oven?” belongs beside the package description. “How do I prepare for an inspection?” may justify a separate checklist.",
    "Write down the one page that should answer each question. Review similar pages before asking a writer for a new article.",
    "Sort customer questions",
    "blog/customer-questions",
  ],
  [
    "Days 11–20",
    "Prepare and approve one change",
    "Draft the revised package description. Ask the operations lead to confirm what the base price includes. Link to the preparation checklist at the point where a tenant needs it.",
    "Keep the earlier wording, the approved edit and the reviewer’s name. Publish in your own site editor and test the quote form on a phone.",
    "Review the draft",
    "content-creation",
  ],
  [
    "Days 21–30",
    "Check the published page and set a review date",
    "Confirm that the live page shows the approved version. Record any price changes, promotions or holidays that could affect demand. Watch for broken links and forms immediately.",
    "Schedule a comparison once you have another full 28 days. If requests are sparse, allow more time. Keep changes in search traffic separate from changes in booking quality.",
    "Compare reporting periods",
    "search-performance",
  ],
];
export default function Resources() {
  return (
    <SiteFrame>
      <Intro tag="Practical guide" title="Plan a month of SEO work on one page">
        Use this schedule with your own website and reporting tools. The first
        month gives you a record of what changed and a date to check the result.
      </Intro>
      <div className="wrap bottom">
        {weeks.map(([time, title, work, record, action, href]) => (
          <section className="month" key={time}>
            <div>
              <span className="label">{time}</span>
              <h2>{title}</h2>
            </div>
            <div>
              <p>{work}</p>
              <p>{record}</p>
              <Link href={"/" + href} className="line">
                {action}
              </Link>
            </div>
          </section>
        ))}
        <div className="copy">
          <h2>What to keep for next month</h2>
          <p>
            Keep a short change log with the page address, decision, evidence,
            reviewer, publication date and next review date. If you need to
            reverse the edit, the previous wording should be easy to find.
          </p>
          <Link className="line" href="/seo-assistant">
            See an approval request
          </Link>
        </div>
      </div>
    </SiteFrame>
  );
}
