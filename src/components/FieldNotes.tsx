import Link from "next/link";
import { KeywordExample, ClickExample } from "./WorkedExamples";
import type { ToolKey } from "./Tour";

type Note = {
  heading: string;
  intro: string;
  caption: string;
  rows: [string, string][];
  action: string;
  href: string;
  link: string;
};
export const notes: Record<ToolKey, Note> = {
  audit: {
    heading: "Read the finding before you change the page",
    intro:
      "The audit reads the HTML at one public address. A missing heading, a short title and an image without a description each call for a different decision.",
    caption: "What goes into the score",
    rows: [
      ["18 points", "Successful response and no detected noindex instruction"],
      ["26 points", "Title and search description"],
      ["30 points", "Secure connection, canonical address and main heading"],
      ["26 points", "Mobile viewport, image descriptions and structured data"],
    ],
    action:
      "A score of 92 can mean one eight-point check failed. Open the evidence first. A decorative image may correctly have an empty description. The audit excludes unavailable field performance data. It cannot confirm that Google has indexed the page.",
    href: "/blog/page-titles",
    link: "Review a page title",
  },
  keywords: {
    heading: "Compare a popular phrase with one that brings buyers",
    intro:
      "A bakery can attract a lot of readers with recipes. If it needs more orders, a smaller group looking for delivery may be worth serving first. Change the sample inputs to see how that decision affects the score.",
    caption: "Opportunity score",
    rows: [],
    action:
      "Business relevance carries 30% of the score. Demand, intent and ranking feasibility each carry 20%. A gap in existing coverage accounts for the remaining 10%. The trial uses sample or entered values. Missing estimates reduce confidence. Ad competition measures bidding and cannot substitute for organic difficulty.",
    href: "/blog/customer-questions",
    link: "Decide whether to create a page",
  },
  content: {
    heading: "Why can a high-scoring draft still fail?",
    intro:
      "A 250-word draft can earn points for headings, keywords and attached links while falling short of the length requirement. The editor checks a sample draft against six criteria and shows any issue that blocks approval. Fix the issue and run the review again.",
    caption: "Draft review weights",
    rows: [
      ["25%", "Evidence from attached sources"],
      ["20% each", "Search intent and originality"],
      ["15%", "Relevance to the topic"],
      ["10% each", "Readability and on-page SEO"],
    ],
    action:
      "The demo requires 85 points and no blocking issues. Missing sources or a draft under 300 words can block approval. These are screening rules. A reviewer still needs to open the sources, verify claims and check originality. Ask a qualified expert to review medical, legal or financial guidance.",
    href: "/blog/service-page",
    link: "Use the publication checklist",
  },
  competitors: {
    heading: "Which competitor should you learn from?",
    intro:
      "A family hotel can lose a booking to another hotel or lose a search click to a travel guide. Those are different problems. The trial uses a sample comparison to show how to separate them.",
    caption: "Example search · family rooms near the station",
    rows: [
      ["Hotel next door", "Lists beds, occupancy and the price of a cot."],
      ["Travel guide", "Shows station exits and walking distances."],
      [
        "Your room page",
        "Includes photos but leaves out sleeping arrangements.",
      ],
      ["First edit", "Confirm bed sizes and maximum occupancy with reception."],
    ],
    action:
      "Start with information only your business can verify. If the question keeps coming up at reception, answer it near the booking button. A topic appearing on another site is a reason to investigate, never a reason to copy its text.",
    href: "/seo-assistant",
    link: "Prioritise a content gap",
  },
  analytics: {
    heading: "What changed when clicks fell?",
    intro:
      "Compare the same page over two equal periods. Hold the country, device and search type constant. Use the example below to separate a drop in demand from a change in how often people choose the result.",
    caption: "Click-through rate",
    rows: [],
    action:
      "The workspace shows sample figures. Check your own Search Console data before changing a page. Separate brand searches from discovery searches and allow for reporting delays. A higher click rate still needs a check against qualified enquiries or sales.",
    href: "/seo-professionals",
    link: "Investigate competing pages",
  },
  tasks: {
    heading: "What belongs in an approval request?",
    intro:
      "An editor needs enough context to decide whether a change is worth the effort. A useful task names the affected page, the evidence, who can verify it and how to check the result.",
    caption: "Example task · installation guide",
    rows: [
      [
        "Finding",
        "Three support articles describe setup but none links to the installation guide.",
      ],
      [
        "Proposed edit",
        "Link to the guide at the first setup step in each article.",
      ],
      ["Owner and effort", "Documentation editor · one short review"],
      [
        "Verification",
        "Test all three links. Compare guide visits and repeat setup tickets over equal periods.",
      ],
    ],
    action:
      "In Tasks, approve or reject a sample request and see how its status changes. Approval only updates the demo. For a live site, record the previous version and ask the site owner to review changes to redirects, indexing rules and canonical addresses.",
    href: "/resources",
    link: "Build a 30-day work plan",
  },
  answers: {
    heading:
      "A name in an answer and a link to your site tell different stories",
    intro:
      "A hotel can appear in an AI recommendation while a booking directory gets the link. Review the answer and its sources together to find out which page the reader can actually visit.",
    caption: "Illustrative scan · five customer questions",
    rows: [
      [
        "4 of 5",
        "Four searches returned usable answers. One failed and was excluded.",
      ],
      [
        "50% visibility",
        "Two of the four answers named the hotel in the text.",
      ],
      ["25% citation rate", "One answer cited the hotel’s own domain."],
      [
        "Next check",
        "Compare the directory’s room details with the hotel’s booking page.",
      ],
    ],
    action:
      "The operator pilot sends up to five unbranded questions to OpenAI web search. Each answer counts once per metric. Only attached citations to the exact website or its www address count. A negative mention counts too. The manual tool checks pasted text and links separately. Neither method measures every customer’s results.",
    href: "/blog/ai-citations",
    link: "Trace a citation to its source",
  },
};
export function FieldNotes({ tool }: { tool: ToolKey }) {
  const note = notes[tool];
  return (
    <section className="wrap walk">
      <div>
        <h2>{note.heading}</h2>
        <p>{note.intro}</p>
        <p className="mt-5">{note.action}</p>
        <div className="walkLinks">
          <Link className="line" href={note.href}>
            {note.link}
          </Link>
        </div>
      </div>
      {tool === "keywords" ? (
        <KeywordExample />
      ) : tool === "analytics" ? (
        <ClickExample />
      ) : (
        <Example caption={note.caption} rows={note.rows} />
      )}
    </section>
  );
}
export function Example({
  caption,
  rows,
}: {
  caption: string;
  rows: [string, string][];
}) {
  return (
    <figure className="fieldExample">
      <figcaption>{caption}</figcaption>
      <dl>
        {rows.map(([a, b]) => (
          <div key={a}>
            <dt>{a}</dt>
            <dd>{b}</dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
