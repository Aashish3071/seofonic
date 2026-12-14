export type FaqItem = { q: string; a: string };

export const faqs = {
  home: [
    {
      q: "Is the website audit really free?",
      a: "Yes. Paste any public page and get a score and a list of fixes. It doesn’t start the trial and needs no card.",
    },
    {
      q: "What do I get in the 7-day trial?",
      a: "Full access to the workspace with a sample project, so you can try every tool before plans go on sale.",
    },
    {
      q: "Do I need to know SEO?",
      a: "No. Every finding comes with a plain explanation and a suggested fix.",
    },
    {
      q: "Will Seofonic change my website without asking?",
      a: "Never. You approve every change before it goes live.",
    },
    {
      q: "Does Seofonic guarantee rankings?",
      a: "No tool can. Seofonic shows you what to fix and measures what changed.",
    },
    {
      q: "When can I buy a plan?",
      a: "Plans are being finalised. Until then, the website audit and the 7-day trial are free.",
    },
  ],
  keywordResearch: [
    {
      q: "Where do the search numbers come from?",
      a: "From your own estimates while you’re on the trial. A connection to Google Keyword Planner is planned, so the workspace can show real monthly numbers.",
    },
    {
      q: "How is the opportunity score worked out?",
      a: "Business relevance counts for 30%, demand, intent and ranking feasibility for 20% each, and gaps in your current pages for 10%.",
    },
    {
      q: "Why not just target the most popular searches?",
      a: "A popular search can bring readers who never buy. A smaller search from people ready to order is often worth more.",
    },
    {
      q: "Do I need SEO experience?",
      a: "No. Each score comes with a plain explanation.",
    },
  ],
  pricing: [
    {
      q: "What happens after seven days?",
      a: "The trial ends on its own, with no charge. Save anything you want to keep before it expires.",
    },
    {
      q: "What’s included in the trial?",
      a: "You can add one website, review its homepage, confirm your business details, score keywords and check AI answers you paste in. The trial doesn’t connect to your site or publish changes.",
    },
    {
      q: "Is the website audit part of the trial?",
      a: "No. The free audit checks any public page on its own and doesn’t start a trial.",
    },
    {
      q: "Can I use Seofonic for several clients?",
      a: "Each trial covers one website. Multi-client access is planned for the Agency plan.",
    },
    {
      q: "Can I switch plans later?",
      a: "Yes. Once plans are on sale you’ll be able to move up or down at any time.",
    },
    {
      q: "Are these prices final?",
      a: "Not yet. Prices and allowances shown here are proposed and may change before plans go on sale.",
    },
  ],
} satisfies Record<string, FaqItem[]>;
