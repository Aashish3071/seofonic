import Link from "next/link";
import { products } from "./library";
import { Tour, type ToolKey } from "./Tour";

const copy: Record<ToolKey, string[]> = {
  answers: [
    "Find out who gets mentioned in AI answers",
    "A customer asks for a recommendation and gets a shortlist. Check a pasted answer for your name and links, or prepare questions for the operator-led monitoring pilot. The pilot reports brand mentions and source citations separately.",
    "Find out whether a recommendation mentions your business by name or sends customers to a directory.",
    "Show the client the exact answer you reviewed. Compare the cited information with the client’s own page and propose a specific edit.",
  ],
  audit: [
    "Find the fixes that matter first",
    "Enter a public page address. Seofonic checks its title, headings and image descriptions, then shows the issue alongside a suggested fix. Start with the page that brings in enquiries.",
    "Check your booking page after a redesign and catch missing details before sending customers there.",
    "Give a developer the exact page and issue, then repeat the check to confirm the fix.",
  ],
  keywords: [
    "Choose the right page for each search",
    "Add a phrase and any search estimates you have. Seofonic groups searches by what people want to do and scores the opportunity. A confidence label shows when the evidence is thin.",
    "Decide whether to update a service page or write a guide using questions you hear in the shop.",
    "Explain a topic choice to a client using customer intent, demand and how difficult the search looks.",
  ],
  content: [
    "Give readers enough detail to decide",
    "Edit a sample draft and run a review. Check the evidence behind its claims, how well it answers the question and how easy it is to read. Review flagged passages before approval.",
    "Replace vague promises with useful details such as prices, deadlines and service limits.",
    "Give writers specific feedback and show clients which claims still need confirmation.",
  ],
  competitors: [
    "See what other pages answer",
    "Compare businesses that sell the same service with publishers that appear for the same searches. The sample report highlights shared topics and gaps worth investigating.",
    "Find questions a competing shop answers that your customers still have to call about.",
    "Separate direct competitors from guides and directories when recommending pages for a client brief.",
  ],
  analytics: [
    "See which searches lead to visits",
    "Compare how often a result appeared with the clicks it earned. The sample report pairs each search with its page so you can investigate why people chose one result over another.",
    "Spot a popular service that gets overlooked and review its title, offer and location.",
    "Show a client which pages earned visits and explain what you’ll test next. Check bookings separately.",
  ],
  tasks: [
    "Agree on the next edit",
    "Open a suggested task to see the evidence, likely benefit and effort involved. Approve or reject the change in the demo and review its status before moving on.",
    "Make time for changes on important sales pages before tackling less urgent edits.",
    "Give the client a clear reason to approve a change and a way to check the result after publication.",
  ],
};

export function Walkthrough({
  item,
  detail = false,
}: {
  item: (typeof products)[number];
  detail?: boolean;
}) {
  const tool = item.tab as ToolKey;
  const [title, body, business, agency] = copy[tool];
  return (
    <section className="walk wrap" id={tool}>
      <div>
        <span className="label">
          {item.name} · {tool === "audit" ? "Free" : "7-day trial"}
        </span>
        <h2>{title}</h2>
        <p>{body}</p>
        <dl>
          <dt>For businesses</dt>
          <dd>{business}</dd>
          <dt>For agencies</dt>
          <dd>{agency}</dd>
        </dl>
        {detail && tool !== "audit" && (
          <p className="note">
            This shared demo may reset. Use sample information only.
          </p>
        )}
        <div className="walkLinks">
          <Link
            className="action"
            href={
              tool === "audit"
                ? detail
                  ? "#check"
                  : "/website-health#check"
                : "/app?view=" + tool
            }
          >
            {tool === "audit" ? "Free website audit" : "Try for 7 days"}
          </Link>
          {!detail && (
            <Link className="line" href={"/" + item.slug}>
              How it works
            </Link>
          )}
        </div>
      </div>
      <Tour tool={tool} />
    </section>
  );
}
