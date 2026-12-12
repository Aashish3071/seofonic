import { type ToolKey } from "./Tour";
import { FieldNotes, Example } from "./FieldNotes";
import Link from "next/link";
import { Intro, SiteFrame } from "./CustomerSite";
import { LandingAuditHero } from "./LandingAuditHero";
import { products, audiences, guides } from "./library";

export function Product({ item }: { item: (typeof products)[number] }) {
  return (
    <SiteFrame>
      <Intro tag={item.name} title={item.title}>
        {item.summary}
      </Intro>
      {item.tab === "audit" && (
        <div className="wrap" id="check">
          <LandingAuditHero />
        </div>
      )}
      {item.tab !== "audit" && (
        <div className="wrap detailAction">
          <Link className="action" href={"/app?view=" + item.tab}>
            {item.tab === "answers"
              ? "Review an AI answer"
              : "Try " + item.name.toLowerCase()}
          </Link>
        </div>
      )}
      <FieldNotes tool={item.tab as ToolKey} />
      <section className="wrap nextPage">
        <h2>{item.caseTitle}</h2>
        <p>{item.example}</p>
        <p>{item.tip}</p>
        <Link className="line" href={"/products#" + item.tab}>
          See the interactive example
        </Link>
      </section>
    </SiteFrame>
  );
}
const briefs: Record<
  string,
  { title: string; caption: string; steps: string; rows: [string, string][] }
> = {
  agencies: {
    title: "A hotel wants more direct bookings",
    caption: "Example client approval note",
    steps: "From client request to monthly report",
    rows: [
      ["Page", "Family rooms"],
      ["Proposed title", "Family rooms for four in York | Stonegate Hotel"],
      [
        "Awaiting confirmation",
        "Does every room sleep four? Check the booking inventory before editing.",
      ],
      [
        "Report back",
        "Clicks to the room page, completed reservations and any change in availability.",
      ],
    ],
  },
  "small-business": {
    title: "Which jobs can you take this week?",
    caption: "Sample business profile",
    steps: "Make a service easier to book",
    rows: [
      [
        "Confirmed by owner",
        "The workshop services brakes and tyres on electric bikes.",
      ],
      ["Still to confirm", "Whether staff can repair batteries or motors."],
      ["Customer action", "Call with the bike model before bringing it in."],
      ["Measure", "How many calls turn into jobs the workshop can accept?"],
    ],
  },
  "marketing-teams": {
    title: "Answer a question that holds up a sale",
    caption: "Example editorial brief",
    steps: "Hand off a draft without losing context",
    rows: [
      ["Question", "How long does switching payroll providers take?"],
      ["Source", "Onboarding checklist and recent migration records."],
      [
        "Reviewer",
        "The implementation lead checks the timeline and exceptions.",
      ],
      [
        "Reader’s next step",
        "Request a migration estimate for the next pay cycle.",
      ],
    ],
  },
  "seo-professionals": {
    title: "Two pages compete for the same search",
    caption: "Sample query review",
    steps: "Decide which page should serve the query",
    rows: [
      ["Query", "Buy a 58 mm espresso tamper"],
      ["Collection page", "Shows tools in six different sizes."],
      ["Product page", "Confirms the size, stock and delivery date."],
      [
        "Test",
        "Link directly to the 58 mm product and compare clicks to both pages after the update.",
      ],
    ],
  },
};
const paths: Record<string, [ToolKey, string, string][]> = {
  agencies: [
    [
      "audit",
      "Document the issue",
      "Save the page address and the wording customers see today.",
    ],
    [
      "tasks",
      "Agree on a change",
      "Share the proposed edit with the client and agree who will approve it.",
    ],
    [
      "analytics",
      "Report on the result",
      "Compare equivalent periods and check whether more visits led to bookings.",
    ],
  ],
  "small-business": [
    [
      "keywords",
      "Listen to buyers",
      "List phrases from real enquiries and group them by service.",
    ],
    [
      "audit",
      "Check the page",
      "Look for missing details that make it harder to identify your services.",
    ],
    [
      "content",
      "Make booking easy",
      "Confirm opening hours and prices, then follow the booking link on a phone.",
    ],
  ],
  "marketing-teams": [
    [
      "competitors",
      "Find a useful angle",
      "Look for a question that competing articles leave open.",
    ],
    [
      "content",
      "Review the brief",
      "Check the draft against a specific buyer question.",
    ],
    [
      "tasks",
      "Assign a reviewer",
      "Agree who can verify the facts and approve the final text.",
    ],
  ],
  "seo-professionals": [
    [
      "analytics",
      "Identify the page",
      "Look at queries with high visibility and few clicks.",
    ],
    [
      "keywords",
      "Check search intent",
      "Decide what someone expects to see when they arrive.",
    ],
    [
      "audit",
      "Verify your changes",
      "Run a fresh check on the published page and save your findings.",
    ],
  ],
};
export function Audience({ item }: { item: (typeof audiences)[number] }) {
  const brief = briefs[item.slug];
  return (
    <SiteFrame>
      <Intro tag={item.name} title={item.title}>
        {item.summary}
      </Intro>
      <section className="wrap walk">
        <div>
          <h2>{brief.title}</h2>
          <p>{item.example}</p>
          <p className="mt-5">{item.tip}</p>
          <div className="walkLinks">
            <Tool index={item.tool} />
            <Link href="/app" className="line">
              Try for 7 days
            </Link>
          </div>
        </div>
        <Example caption={brief.caption} rows={brief.rows} />{" "}
      </section>
      <section className="wrap space">
        <h2>{brief.steps}</h2>
        <div className="indexList">
          {paths[item.slug].map(([tool, title, body]) => {
            const entry = products.find((p) => p.tab === tool)!;
            return (
              <Link href={"/" + entry.slug} key={tool}>
                <h3>{title}</h3>
                <p>{body}</p>
                <small>{entry.name}</small>
              </Link>
            );
          })}
        </div>
      </section>
    </SiteFrame>
  );
}
function Tool({ index }: { index: number }) {
  return (
    <Link className="line" href={"/" + products[index].slug}>
      {products[index].name}
    </Link>
  );
}
export function Article({ item }: { item: (typeof guides)[number] }) {
  return (
    <SiteFrame>
      <Intro tag="Seofonic blog" title={item.name}>
        {item.summary}
      </Intro>
      <article className="copy bottom">
        {item.sections.map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
        <Tool index={item.tool} />{" "}
        <Link href="/blog" className="line">
          More articles
        </Link>
      </article>
    </SiteFrame>
  );
}
