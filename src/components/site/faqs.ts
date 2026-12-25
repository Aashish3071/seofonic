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
      a: "No. It sends an article to your site only after you approve it, unless you turn on automatic publishing. You make every other change yourself.",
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
  websiteAudit: [
    {
      q: "Is the website audit free?",
      a: "Yes. Check any public page with no account or card. It doesn’t start the trial.",
    },
    {
      q: "What does it check?",
      a: "Fourteen things: a secure connection, whether the page loads and can be indexed, the title, the search description, the canonical address, the main heading, the mobile viewport, image descriptions, structured data, real-visitor speed data, whether AI search crawlers are allowed, whether the page reads without JavaScript, business details for AI tools, and an llms.txt file.",
    },
    {
      q: "Why is a check marked unavailable?",
      a: "Some data, such as real-visitor speed, isn’t published for every page. An unavailable check carries no weight, so it can’t lower your score.",
    },
    {
      q: "Does a high score mean my page will rank?",
      a: "No. The score shows whether search engines can read the page clearly. Ranking also depends on what the page says and who else answers the same search.",
    },
    {
      q: "Can it check a page behind a login?",
      a: "No. It reads the public version of a page, the same way a search engine does.",
    },
  ],
  aiSeo: [
    {
      q: "Which AI assistants does it work with?",
      a: "You can paste an answer from any assistant into the review. The monitoring pilot runs questions through OpenAI web search.",
    },
    {
      q: "What’s the difference between a mention and a citation?",
      a: "A mention is your name in the answer text. A citation is a link to your own website. An answer can mention you and still send the reader to a directory.",
    },
    {
      q: "Why test with questions that leave out my brand?",
      a: "A question that names you already supplies the answer. New customers ask about the service, so that’s the test that shows whether you’re found.",
    },
    {
      q: "Can Seofonic make AI answers recommend me?",
      a: "No one can promise that. Seofonic shows what answers say and which sources they rely on, so you can correct the details customers need.",
    },
  ],
  competitorResearch: [
    {
      q: "How do I know who my competitors are?",
      a: "Search for your main service the way a customer would. The businesses and guides that appear are the pages to compare.",
    },
    {
      q: "Will Seofonic copy a competitor’s content?",
      a: "No. It points out questions other pages answer and yours doesn’t. The answer should come from what your business can confirm.",
    },
    {
      q: "Does it track competitor rankings?",
      a: "It shows which sites are in Google’s top 10 for up to five of your saved keywords, when that check is switched on for your workspace. It looks when you ask and doesn’t follow positions over time. The main comparison is of what pages cover.",
    },
    {
      q: "What can I try in the trial?",
      a: "Add your website and up to five competitors. Seofonic reads their public pages and lists the topics they cover that you don’t. Nothing is made up: anything it couldn’t read shows as unknown.",
    },
  ],
  contentReview: [
    {
      q: "Does Seofonic write the page for me?",
      a: "It drafts fixes and reviews drafts against six criteria. A person on your team still checks the facts and approves the final text.",
    },
    {
      q: "Why does a draft need 85?",
      a: "It’s the bar Seofonic sets for a page that’s ready for a person to sign off. The score shows which of the six parts needs more work.",
    },
    {
      q: "What stops a draft from being ready?",
      a: "A draft with no attached sources, or one under 300 words, is blocked whatever its score.",
    },
    {
      q: "Can it check medical, legal or financial advice?",
      a: "Not on its own. Ask a qualified expert to review that kind of guidance before you publish it.",
    },
    {
      q: "Can it publish to my website?",
      a: "Yes. Connect WordPress, Webflow, Shopify or Ghost with a key you make there, and approved articles go straight to your site. Any other site can take them by webhook, directly or through Zapier or Make. You can also post an article by hand, and Seofonic checks that the page is live.",
    },
  ],
  seoPlanning: [
    {
      q: "Where do the tasks come from?",
      a: "From findings in the audit, keyword research, competitor research and content review. Each task keeps the evidence it came from.",
    },
    {
      q: "Will Seofonic change my website on its own?",
      a: "No. You or your team make the page changes in each task. The one thing Seofonic can send to your site is an article, and only if you connect your site or set up a webhook for it.",
    },
    {
      q: "Can I give tasks to my team?",
      a: "Every task has an owner. Team roles across several clients are planned for the Agency plan.",
    },
    {
      q: "How do I know a change worked?",
      a: "Each task says what to check once the change is live. Search reports for changed pages are coming soon with Google Search Console.",
    },
  ],
  searchPerformance: [
    {
      q: "When will search performance be available?",
      a: "It needs Google Search Console, which is coming soon. Until then, the trial includes a sample report so you can see the layout.",
    },
    {
      q: "Will I need to connect Google Search Console?",
      a: "Yes. Seofonic will ask for read access to your property, and you approve the connection.",
    },
    {
      q: "Why compare equal periods?",
      a: "Search demand changes by season and by day of the week. Comparing the same number of days before and after a change gives a fairer picture.",
    },
    {
      q: "Do more clicks mean more customers?",
      a: "Not always. Check enquiries or sales from the page as well, because a click from the wrong search doesn’t turn into business.",
    },
  ],
  smallBusinesses: [
    {
      q: "How much does it cost?",
      a: "The website audit is free. Plans are proposed from $19 a month, and you can try the whole workspace for 7 days with no card.",
    },
    {
      q: "How much time does it take each week?",
      a: "Most weeks it’s a short list of tasks. Pick one, make the change and check it off.",
    },
    {
      q: "Do I need a developer?",
      a: "Usually not. Most fixes are words you change in your own site editor, like a page title or opening hours.",
    },
  ],
  marketingTeams: [
    {
      q: "How does it fit with the writers we already have?",
      a: "Seofonic gives each writer a brief built from a real customer question and reviews the draft before it goes to an editor.",
    },
    {
      q: "Who approves a draft?",
      a: "Someone on your team. A draft needs a score of 85 and no blocking issues, then a person checks the facts and signs it off.",
    },
    {
      q: "Can several people work in one workspace?",
      a: "Every task has an owner, so you can see who is writing and who is reviewing. Team roles are planned for the Agency plan.",
    },
  ],
  agencies: [
    {
      q: "Can I manage several clients?",
      a: "Separate client workspaces and approval queues are planned for the Agency plan, which is in early access. The trial covers one website.",
    },
    {
      q: "Can I show a client the evidence?",
      a: "Yes. Every finding keeps the page address, what the audit saw and the suggested fix, so you can explain each change.",
    },
    {
      q: "Can I use client data in the trial?",
      a: "Use public page addresses for the audit. The shared trial uses a sample project for everything else.",
    },
  ],
  seoSpecialists: [
    {
      q: "Where does the data come from?",
      a: "The audit reads the public page. Keyword numbers come from your own estimates until Google Keyword Planner is connected, and page reports need Google Search Console, which is coming soon.",
    },
    {
      q: "Can I see how scores are worked out?",
      a: "Yes. Each score shows its parts and their weights, and the audit shows the evidence for every check.",
    },
    {
      q: "Does it check AI answers?",
      a: "Yes. It separates mentions of a business from links to its site, and shows which sources an answer relied on.",
    },
  ],
  pricing: [
    {
      q: "What happens after seven days?",
      a: "The trial ends on its own, with no charge. Save anything you want to keep before it expires.",
    },
    {
      q: "What’s included in the trial?",
      a: "You can add one website, review its homepage, confirm your business details, score keywords and check AI answers you paste in. You can also send approved articles to your site, or post them by hand.",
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
