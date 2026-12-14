import { audiences } from "../library";
import { routes } from "./routes";
import type { AudienceContent } from "./AudiencePage";

type Tool =
  | "audit"
  | "keywords"
  | "content"
  | "competitors"
  | "analytics"
  | "tasks"
  | "answers";

const tools: Record<Tool, { name: string; href: string }> = {
  audit: { name: "Website audit", href: routes.websiteAudit },
  keywords: { name: "Keyword research", href: routes.keywordResearch },
  content: { name: "Content review", href: routes.contentReview },
  competitors: { name: "Competitor research", href: routes.competitorResearch },
  analytics: { name: "Search performance", href: routes.searchPerformance },
  tasks: { name: "SEO planning", href: routes.seoPlanning },
  answers: { name: "AI SEO", href: routes.aiSeo },
};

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
const paths: Record<string, [Tool, string, string][]> = {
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
/** The worked example and sample brief for one audience page. */
export function audienceExample(
  slug: string,
): Pick<AudienceContent, "brief" | "example"> {
  const item = audiences.find((entry) => entry.slug === slug)!;
  const brief = briefs[slug];
  return {
    brief: { caption: brief.caption, rows: brief.rows },
    example: {
      title: /[.?!]$/.test(brief.title) ? brief.title : brief.title + ".",
      body: item.example,
      tip: item.tip,
      steps: brief.steps,
      path: paths[slug].map(([tool, title, body]) => ({
        title,
        body,
        tool: tools[tool].name,
        href: tools[tool].href,
      })),
    },
  };
}
