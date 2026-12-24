export const products = [
  {
    slug: "website-health",
    name: "Website audit",
    summary:
      "Find missing page titles, confusing headings and images without descriptions.",
    status: "Free audit",
    title: "What’s missing from your page?",
    caseTitle: "A wedding cake enquiry starts with the search result",
    example:
      "A bakery labels its wedding cake page “Home”. A couple searching in Bristol has no way to tell whether the bakery serves their area.",
    tip: "Try “Custom wedding cakes in Bristol | Olive Bakery” if the location is accurate. Publish the edit in your site editor, then check the same address again.",
    tab: "audit",
  },
  {
    slug: "keyword-research",
    name: "Keyword research",
    summary:
      "Compare the words customers use and decide which searches fit your business.",
    status: "7-day trial",
    title: "Which searches deserve a page?",
    caseTitle: "One topic, two destinations",
    example:
      "“How to bake sourdough” belongs in a recipe. “Order sourdough for delivery” belongs on a page with a delivery area, order deadline and checkout.",
    tip: "Check whether either page already exists before adding a new one. In the trial, enter your own estimates in Keywords. The tool does not fetch live search volumes.",
    tab: "keywords",
  },
  {
    slug: "content-creation",
    name: "Content review",
    summary:
      "Check a draft for unanswered questions and claims that need a source.",
    status: "7-day trial",
    title: "Would a customer have enough information to decide?",
    caseTitle: "Check the promise behind a delivery offer",
    example:
      "A catering page promises “flexible delivery”. A customer organising lunch for 30 needs a delivery area, an order deadline and a minimum spend.",
    tip: "Ask the kitchen to verify each detail against the current order policy. Add the conditions beside the menu and repeat the review before signing off.",
    tab: "content",
  },
  {
    slug: "competitor-research",
    name: "Competitor research",
    summary: "See who else appears for a topic and what their pages cover.",
    status: "7-day trial",
    title: "Who else answers the same question?",
    caseTitle: "Turn a gap into a first-hand answer",
    example:
      "A travel publisher can describe the neighbourhood. Only the hotel can confirm which rooms fit a travel cot without blocking the doorway.",
    tip: "Ask housekeeping to check the layout. Add a photo and explain how to request the cot. Monitor pre-booking questions about room size after the change.",
    tab: "competitors",
  },
  {
    slug: "search-performance",
    name: "Search performance",
    summary:
      "See which searches lead to visits and where people pass over a listing.",
    status: "7-day trial",
    title: "Which pages earn a click?",
    caseTitle: "A search for prices lands on a gallery",
    example:
      "A cake designer sees impressions for “birthday cake prices” but few visits to the gallery. The page shows beautiful work without listing a single price.",
    tip: "Check whether an existing order page answers the question. If it does, link to it beside the photographs. Compare quote requests as well as clicks.",
    tab: "analytics",
  },
  {
    slug: "seo-assistant",
    name: "SEO planning",
    summary: "Turn a website review into a short list of jobs for your team.",
    status: "7-day trial",
    title: "What should you work on first?",
    caseTitle: "When a new article should wait",
    example:
      "Suppose your busiest service page disappears from search after a redesign. Find out whether the page moved or its indexing settings changed before commissioning another article.",
    tip: "Ask the site administrator to confirm the intended address. Once the page is accessible, check the published version and watch for impressions returning.",
    tab: "tasks",
  },
  {
    slug: "ai-seo",
    name: "AI SEO",
    status: "7-day trial",
    tab: "answers",
    title: "Does the AI answer mention your business?",
    summary:
      "Check a pasted answer or build a set of discovery questions. The monitoring pilot separates brand mentions from website citations.",
    caseTitle: "A fair test starts with the question",
    example:
      "For a payroll provider, “Which payroll tools support hourly staff?” tests discovery. Asking whether a named provider supports hourly staff tests a different thing because the prompt supplies its name.",
    tip: "Keep wording and model consistent across runs. Export the original answers before making edits. The monitor keeps up to ten scans in your private workspace. Live searches require an operator code and provider access.",
  },
];
export const audiences = [
  {
    slug: "small-business",
    name: "Small businesses",
    summary: "Help local customers find a service and make an enquiry.",
    title: "Start with the service you sell most",
    example:
      "An independent workshop keeps getting calls about electric bikes. The owner can handle some repairs, but “all electric bike repairs” would bring in work the shop cannot do.",
    tip: "Check the service page, name the repairs you offer and add the details someone needs to book. Ask a new customer what they searched for when they found you.",
    tool: 0,
  },
  {
    slug: "agencies",
    name: "Agencies",
    summary:
      "Show clients what you found, why it matters and what you recommend.",
    title: "Give clients a clear reason for each change",
    example:
      "The family room and double room pages both say “Accommodation”. The account manager can show the client the two titles side by side and explain why a family might miss the right room.",
    tip: "Use public URLs for the audit and fictional project data in the shared trial. Private client workspaces and separate reports are planned for Agency.",
    tool: 0,
  },
  {
    slug: "marketing-teams",
    name: "Marketing teams",
    summary:
      "Give writers a specific customer question to answer in each brief.",
    title: "Build your next brief from a sales call",
    example:
      "When several prospects ask how long a switch takes, give the writer a real timeline with milestones and a list of common delays.",
    tip: "Choose one primary question, assign someone to verify the details and decide what the reader should do next. Use the example content review to see how to check the draft.",
    tool: 2,
  },
  {
    slug: "seo-professionals",
    name: "SEO professionals",
    summary: "Decide which existing pages merit a closer look.",
    title: "Choose a page worth revisiting",
    example:
      "A collection page attracts shoppers looking for one precise size. Some land on the collection, others on the individual item. Before merging either page, check what each group needs.",
    tip: "Explore search terms alongside their landing pages in the sample report. Check your own data for the same pattern and review the results again after making a change.",
    tool: 4,
  },
];
export const guides = [
  {
    slug: "blog/page-titles",
    description:
      "A three-step test for vague page titles such as “Home” or “Our services”: read the tab as a searcher would, lead with the service, then check the page delivers.",
    published: "2026-12-12",
    updated: "2026-12-14",
    name: "How to rewrite a vague page title",
    summary: "A simple test for titles such as “Home” or “Our services”.",
    sections: [
      [
        "Read it without the logo",
        "Open one of your busiest pages and read its browser tab. Imagine seeing those words in a list of ten results. Could you name the service, the business and, if it matters, the location? Write down whatever you had to guess.",
      ],
      [
        "Put the decision first",
        "Take a page titled “Our services | Reed & Co”. If it sells a single service, try “Linen curtain alterations in Bath | Reed & Co”. If the business also sells fabric and offers fittings, keep those on the broader services page and link to the alterations page.",
      ],
      [
        "Check the promise",
        "Read the first paragraph on the page. A customer with curtains to alter needs to know where to bring them, how measurements work and when to expect a quote. If those details are missing, improve the page before changing its title. Run a fresh website check once the edit is live.",
      ],
    ],
    tool: 0,
  },
  {
    slug: "blog/customer-questions",
    description:
      "Use the exact words from customer enquiries to decide whether a question needs one sentence beside your prices or a guide page of its own.",
    published: "2026-12-12",
    updated: "2026-12-14",
    name: "When does a question need its own page?",
    summary:
      "Use customer conversations to choose between a short answer and a new article.",
    sections: [
      [
        "Collect the exact words",
        "Take five recent enquiries. Remove identifying information and copy the questions exactly as customers phrased them. Group the ones that lead to the same answer. “Can you deliver on Saturday?” and “Do you deliver at weekends?” probably belong together.",
      ],
      [
        "Look for a different decision",
        "A Saturday delivery question may need just one sentence beside your delivery fee. “How do I arrange deliveries to 20 offices?” is a different buying decision. It could need a deadline, a spreadsheet template, a quote and a point of contact.",
      ],
      [
        "Give the answer a home",
        "Try writing the shortest complete answer. If it fits naturally beside a price or booking button, put it there. If it takes several steps, create a guide and link to it from the place customers usually get stuck. Ask your support team which questions still come in.",
      ],
    ],
    tool: 1,
  },
  {
    slug: "blog/service-page",
    description:
      "A final check before a service page goes live: read it as a first-time buyer, trace every price and promise, then test the booking path on a phone.",
    published: "2026-12-12",
    updated: "2026-12-14",
    name: "A final read before publishing a service page",
    summary: "Check prices, promises and the path to booking.",
    sections: [
      [
        "Read it as a first-time buyer",
        "Pick a specific customer and a deadline. For example, can someone moving on Friday tell whether your cleaners serve their postcode, bring supplies and have a minimum booking? Circle every detail they would need to call about.",
      ],
      [
        "Check the smallest print",
        "Trace each price to a current rate sheet. If a service starts at $80, describe what that buys and what costs extra. Ask the person handling bookings to check availability claims and cancellation terms.",
      ],
      [
        "Complete the next step",
        "On a phone, follow the booking link. Check that the service name and price survive the handoff. If a form asks for a quote request, tell the reader when to expect a reply and who will contact them.",
      ],
    ],
    tool: 2,
  },
  {
    slug: "blog/ai-citations",
    description:
      "When an AI answer names your business but links elsewhere: save the exact question, check what the source supports, make your page easy to verify, then re-test.",
    published: "2026-12-12",
    updated: "2026-12-14",
    name: "Who gets the click when AI names your brand?",
    summary:
      "Trace an answer back to its source and decide whether the information needs correcting.",
    tool: 6,
    sections: [
      [
        "Save the wording that produced the answer",
        "Imagine a parent asking which local swimming schools take beginners aged four. An answer names your school but links to a community directory. Keep the exact question, the answer, the date and the source link together. A screenshot of the brand name alone loses the evidence you need.",
      ],
      [
        "Read the passage the source actually supports",
        "The directory may confirm that you teach children without confirming the minimum age. Check the current enrolment rules with the instructor. If the directory is out of date, ask its editor for a correction and provide a public link to the policy.",
      ],
      [
        "Make the answer easy to verify",
        "Put the age range, swimming ability and parent attendance rules next to the class times. State which term the rules apply to. A parent should be able to decide whether to book without reading a separate policy document.",
      ],
      [
        "Repeat the check and keep the exceptions",
        "Run the original question again and save the new answer. Did it name the school, give the right age and link to the correct class? Record those three outcomes separately. A link to your own page can still accompany a wrong answer, and one changed response cannot establish a trend.",
      ],
    ],
  },
  {
    slug: "blog/track-ai-brand-mentions-vs-citations",
    description:
      "Learn how to separate AI brand mentions, linked citations, recommendations, and referral visits using Google Search Console, Bing Webmaster Tools, GA4, and repeatable prompt audits.",
    published: "2026-12-15",
    updated: "2026-12-15",
    name: "How to track and report AI brand mentions vs. citations",
    summary:
      "Separate mentions, linked citations, recommendations, and referral visits using first-party search reports and repeatable prompt audits.",
    tool: 6,
    sections: [
      [
        "Define the four AI visibility metrics",
        "Separate brand mentions, linked citations, recommendations, and referral visits before choosing a measurement tool or reporting to stakeholders.",
      ],
      [
        "Check first-party search and analytics reports",
        "Use Google Search Console’s Generative AI performance report, Bing Webmaster Tools’ AI Performance report, and GA4 referral tracking (including utm_source=chatgpt.com).",
      ],
      [
        "Run a repeatable multi-run prompt audit",
        "Document platform, model, search mode, exact prompt, date, market/language, and 3–5 runs per prompt to account for probabilistic variation.",
      ],
      [
        "Match reporting to your site or agency workflow",
        "Tailor cadence and checks for local businesses, larger in-house teams, and agencies managing multiple client domains.",
      ],
    ],
  },
  {
    slug: "blog/why-ai-recommends-competitors",
    description:
      "Competitors showing up in ChatGPT, Google AI Overviews, or Copilot while you are left out? Learn how to audit crawler access, on-page evidence, and third-party citations.",
    published: "2026-12-17",
    updated: "2026-12-17",
    name: "Why AI recommends competitors instead of your business",
    summary:
      "Audit the crawler access, on-page evidence, and third-party citation gaps behind competitor recommendations.",
    tool: 6,
    sections: [
      [
        "Check crawler access and rendering",
        "Confirm Googlebot, Bingbot, and OAI-SearchBot can fetch and read your key service and pricing pages without noindex, nosnippet, or client-side rendering gaps.",
      ],
      [
        "Audit vague copy against buyer sub-questions",
        "Replace broad slogans with concrete scope, pricing conditions, audience fit, and verifiable facts that retrieval systems can corroborate.",
      ],
      [
        "Inspect third-party citations",
        "Log the exact URLs cited alongside competitor recommendations across 3–5 runs per prompt to spot missing directories, reviews, and comparisons.",
      ],
      [
        "Prioritize fixes by business model",
        "Focus on service-area clarity and local listings for local businesses, use-case specificity for B2B/SaaS, and repeatable audits for agencies.",
      ],
    ],
  },
  {
    slug: "blog/blog-posts-that-bring-customers",
    description:
      "Publishing blog posts that get views but no enquiries? Learn how to pick buyer-decision topics, answer real cost and fit questions honestly, and connect posts to your services.",
    published: "2026-12-21",
    updated: "2026-12-21",
    name: "How to write blog posts that bring customers (not just readers)",
    summary:
      "Pick buyer-decision topics, answer real cost and fit questions honestly, and connect posts to your services.",
    tool: 2,
    sections: [
      [
        "Spot why most business blogs miss buyers",
        "Broad definitions and generic tip lists attract casual readers rather than people comparing options or preparing to enquire.",
      ],
      [
        "Use four buyer-decision blog formats",
        "Focus on what drives cost, honest comparisons, realistic timelines, and who your service is—and isn’t—a good fit for.",
      ],
      [
        "Answer the question early with real conditions",
        "Put the direct answer in the first two paragraphs, include ranges and trade-offs, and avoid sounding like a commercial.",
      ],
      [
        "Connect each post to one clear next step",
        "Link naturally to the matching service, pricing, or audit page so interested readers know where to go next.",
      ],
    ],
  },
  {
    slug: "blog/small-business-seo-checklist",
    description:
      "A plain-English, 5-step website SEO checklist for small businesses. Check indexing, search listings, service pages, mobile parity, and verifiable facts on Google, Bing, and AI search.",
    published: "2026-12-25",
    updated: "2026-12-25",
    name: "Website SEO checklist for small business (priority order)",
    summary:
      "Work through indexing, search listings, service pages, mobile parity, and verifiable facts in the order that matters most.",
    tool: 0,
    sections: [
      [
        "Confirm Google and Bing can find your pages",
        "Verify Google Search Console and Bing Webmaster Tools, clear accidental noindex blocks, submit a clean XML sitemap, and stick to one HTTPS URL version.",
      ],
      [
        "Make your search listing clear enough to click",
        "Give every page a specific title, descriptive meta description, and one clear H1 matching the promise in the search result.",
      ],
      [
        "Give every core service its own clear page",
        "Create dedicated service pages with scope, service area, pricing factors, and timelines, supported by buyer-decision blog posts.",
      ],
      [
        "Check the mobile version",
        "Keep content, headings, and metadata equivalent on mobile and desktop, test your enquiry form on a phone, and add descriptive alt text.",
      ],
      [
        "Make business details easy to verify",
        "Match business details across your site and directories, replace vague slogans with concrete facts, and audit AI answers for missing citations.",
      ],
    ],
  },
];
