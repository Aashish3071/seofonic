export const products = [
  {
    slug: "website-health",
    name: "Website audit",
    summary:
      "Find missing page titles, confusing headings and images without descriptions.",
    status: "Free audit",
    title: "What’s missing from your page?",
    example:
      "A bakery’s wedding cake page might have a title that just says “Home”. A title like “Custom wedding cakes in Bristol | Olive Bakery” tells couples what the page offers before they click.",
    tip: "Check the page where you want someone to book or buy. Review each suggestion against what you see on the page, then check again after you publish your changes.",
    tab: "audit",
  },
  {
    slug: "keyword-research",
    name: "Keyword research",
    summary:
      "Compare the words customers use and decide which searches fit your business.",
    status: "7-day trial",
    title: "Which searches deserve a page?",
    example:
      "“How to bake sourdough” and “sourdough delivery near me” both mention bread. One reader needs a recipe. The other wants to place an order.",
    tip: "Add a phrase in Keywords. Review the likely reason for the search and how closely it fits what you sell. Treat a score based on limited data as a starting point.",
    tab: "keywords",
  },
  {
    slug: "content-creation",
    name: "Content review",
    summary:
      "Check a draft for unanswered questions and claims that need a source.",
    status: "7-day trial",
    title: "Would a customer have enough information to decide?",
    example:
      "A catering page promises “flexible delivery”. A customer organising lunch for 30 needs a delivery area, an order deadline and a minimum spend.",
    tip: "Open an example article in Content and read the review alongside the draft. Flag claims that need confirmation from someone who knows the service before publishing.",
    tab: "content",
  },
  {
    slug: "competitor-research",
    name: "Competitor research",
    summary: "See who else appears for a topic and what their pages cover.",
    status: "7-day trial",
    title: "Who else answers the same question?",
    example:
      "For “wedding cake prices”, a local bakery may compete with a national wedding directory in search results. Only one of them can take the order, but both can explain the cost.",
    tip: "Look at the example competitors. Separate businesses that sell a similar service from publishers that cover the subject. Choose a question you can answer with first-hand experience.",
    tab: "competitors",
  },
  {
    slug: "search-performance",
    name: "Search performance",
    summary:
      "See which searches lead to visits and where people pass over a listing.",
    status: "7-day trial",
    title: "Which pages earn a click?",
    example:
      "If a delivery page appears often for “birthday cake prices” but gets few clicks, read the title and the page together. Can a shopper actually find a price there?",
    tip: "Use the sample report to compare how often a result appeared with how often someone clicked. Check the search phrase and the page before deciding what to change.",
    tab: "analytics",
  },
  {
    slug: "seo-assistant",
    name: "SEO planning",
    summary: "Turn a website review into a short list of jobs for your team.",
    status: "7-day trial",
    title: "What should you work on first?",
    example:
      "If your most popular service page can’t appear in search, investigate that before spending the afternoon rewriting older blog posts.",
    tip: "Open Tasks and choose one change that affects a key page. Write down who will make the change and how you’ll confirm it worked.",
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
    example:
      "A hotel appears in an answer about family stays, but the source is a travel directory. Check whether your own room page gives the same details about beds, occupancy and breakfast.",
    tip: "Ask a question your customers use. Copy the answer with its full source URLs into AI SEO. Compare the cited pages with your own, update any missing facts and repeat the question later. Results reflect only the answer you paste.",
  },
];
export const audiences = [
  {
    slug: "small-business",
    name: "Small businesses",
    summary: "Help local customers find a service and make an enquiry.",
    title: "Start with the service you sell most",
    example:
      "A repair shop gets calls every day asking whether it fixes electric bikes. The website only lists “bike repairs”. That recurring question is a good first edit.",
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
      "A hotel wants more direct bookings. Its family room page has the same title as every other room. Show the client the current title alongside one that names the room, location and guest capacity.",
    tip: "Run the free check on a public client page. Pick one finding and explain the customer problem it creates. Agree on a change, record the date and review bookings with the client. Separate client workspaces and agency reports are planned.",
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
      "A category page appears for dozens of queries about a single product. Check whether the product page gives a more useful answer and whether visitors can reach it easily.",
    tip: "Explore search terms alongside their landing pages in the sample report. Check your own data for the same pattern and review the results again after making a change.",
    tool: 4,
  },
];
export const guides = [
  {
    slug: "blog/page-titles",
    name: "How to rewrite a vague page title",
    summary: "A simple test for titles such as “Home” or “Our services”.",
    sections: [
      [
        "Read it without the logo",
        "Open one of your busiest pages and read its browser tab. Imagine seeing those words in a list of ten results. Could you name the service, the business and, if it matters, the location? Write down whatever you had to guess.",
      ],
      [
        "Put the decision first",
        "Take a page titled “Our services | Reed & Co”. If it sells a single service, try “Same-day bicycle repairs in Leeds | Reed & Co”. Keep “same-day” only if the shop can deliver on it. If the page covers everything from repairs to rentals, choose a broader title or link to a dedicated repairs page.",
      ],
      [
        "Check the promise",
        "Read the first paragraph on the page. A visitor expecting a same-day repair should find the cut-off time, any restrictions and how to book. If those details are missing, improve the page before changing its title. Run a fresh website check once the edit is live.",
      ],
    ],
    tool: 0,
  },
  {
    slug: "blog/customer-questions",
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
];
