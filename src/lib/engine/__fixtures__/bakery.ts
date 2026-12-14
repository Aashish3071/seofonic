/**
 * The worked example from the design doc: Maple Crumb Bakery in Pune, 28 days
 * to 30 Nov 2026. Every number the doc quotes comes out of this data, so the
 * tests check the engine against the doc. All names and sites are made up.
 */
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import type { AuditReport, BusinessProfileField } from "@/lib/types";
import type { AiAnswer, AiEngine, AiPrompt, Dataset, KeywordIdea, QueryDay } from "../model";
import { isBranded } from "../searchData";
import { addDays } from "../stats";

export const SITE = "https://maplecrumb.example";
export const CAKE_PAGE = `${SITE}/cakes/eggless-chocolate`;
export const SOURDOUGH_PAGE = `${SITE}/blog/how-to-store-sourdough`;
export const FOOD_BLOG_LIST = "https://punefoodtrail.example/best-eggless-bakeries-in-pune";
export const COMPETITOR = "butterbloom.example";
export const BRAND = "Maple Crumb Bakery";

/** Last finished Search Console day of the first analysis. */
export const END = "2026-11-30";
export const AS_OF = "2026-12-03";
/** Last finished day when the title change is measured again. */
export const AFTER_END = "2026-12-30";
export const AFTER_AS_OF = "2027-01-02";

export const ROBOTS_BLOCKING = `User-agent: OAI-SearchBot
Disallow: /

User-agent: PerplexityBot
Disallow: /

User-agent: *
Allow: /
`;
export const ROBOTS_OPEN = "User-agent: *\nAllow: /\n";
export const LLMS = `# Maple Crumb Bakery

> Small-batch bakery in Pune: sourdough, eggless cakes and same-day delivery.

- [Eggless chocolate cake](${CAKE_PAGE})
`;

const filler = (words: number) =>
  "Every loaf and cake is baked by hand in our Baner kitchen each morning using flour from a mill near Nashik. ".repeat(
    Math.ceil(words / 20),
  );

export const HOME_HTML = `<!doctype html><html lang="en"><head>
<title>Maple Crumb Bakery | Fresh Breads and Eggless Cakes in Pune</title>
<meta name="description" content="Small-batch sourdough, pastries and eggless cakes baked fresh every morning in Pune, with same-day delivery across the city.">
<link rel="canonical" href="${SITE}/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:site_name" content="Maple Crumb Bakery">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Maple Crumb Bakery","url":"${SITE}/"}</script>
</head><body>
<h1>Maple Crumb Bakery</h1>
<p>${filler(90)}</p>
<h2>Eggless cakes and bakes in Pune</h2>
<p>Our eggless range covers chocolate, red velvet and fresh fruit cakes.</p>
<h2>Sourdough and breads</h2>
<p>Country loaves, rye and focaccia, ready from 8 am.</p>
<img src="/shop.jpg" alt="The bakery counter in Baner">
</body></html>`;

export const CAKE_HTML = `<!doctype html><html lang="en"><head>
<title>Product</title>
<meta name="description" content="Rich eggless chocolate cake baked fresh in Pune from ₹650. Order by 2 pm for same-day delivery across the city.">
<link rel="canonical" href="${CAKE_PAGE}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Eggless chocolate cake","offers":{"@type":"Offer","price":"650","priceCurrency":"INR"}}</script>
</head><body>
<h1>Eggless chocolate cake</h1>
<p>A rich eggless chocolate cake with dark chocolate ganache, from ₹650 for half a kilo. Order by 2 pm for same-day delivery anywhere in Pune.</p>
<p>${filler(80)}</p>
<img src="/cake.jpg" alt="Eggless chocolate cake with ganache">
</body></html>`;

const CRAWLED_AT = "2026-12-03T09:00:00.000Z";

export function auditPage(
  url: string,
  html: string,
  opts: { robots?: string; llms?: string | null; status?: number } = {},
): AuditReport {
  const { report } = analyzeHtmlForAudit({
    url,
    html,
    statusCode: opts.status ?? 200,
    loadTimeMs: 400,
    fieldData: { status: "no_data" },
    robotsTxt: { statusCode: 200, contentType: "text/plain", text: opts.robots ?? ROBOTS_BLOCKING },
    llmsTxt:
      opts.llms === null
        ? { statusCode: 404, contentType: "text/html", text: "Not found" }
        : { statusCode: 200, contentType: "text/markdown", text: opts.llms ?? LLMS },
  });
  return { ...report, crawledAt: CRAWLED_AT };
}

/** Spreads 28-day totals evenly over the days of a period, one row per day. */
export function spread(
  query: string,
  page: string,
  to: string,
  impressions: number,
  clicks: number,
  position: number,
  provisional = false,
  days = 28,
): QueryDay[] {
  const rows: QueryDay[] = [];
  for (let i = 0; i < days; i += 1) {
    const share = (total: number) => Math.floor(total / days) + (i < total % days ? 1 : 0);
    rows.push({
      query,
      page,
      date: addDays(to, -(days - 1) + i),
      impressions: share(impressions),
      clicks: share(clicks),
      position,
      branded: isBranded(query, [BRAND, "Maple Crumb"]),
      provisional,
    });
  }
  return rows;
}

/** 37 pastries, one query and one menu page each, to give the site its own click-rate curve. */
export const PASTRIES =
  "croissant focaccia baguette brioche ciabatta bagel muffin scone brownie cookie cupcake macaron eclair tart danish pretzel biscotti pavlova tiramisu cheesecake doughnut madeleine strudel baklava churro waffle panettone babka challah kouign profiterole cannoli palmier financier galette crumble pie".split(
    " ",
  );
/** Click rates, per thousand, chosen so the site's curve at positions 4-5 is median 5.1%, middle half 3.8% to 6.4%. */
export const PASTRY_CLICKS = [
  31, 32, 33, 34, 35, 36, 37, 37, 38, 38, 40, 42, 44, 46, 48, 49, 50, 51, 51, 53, 55, 57, 59, 60, 62, 63, 64, 64,
  66, 68, 70, 72, 75, 78, 80, 85, 90,
];
const PASTRY_POSITIONS = [3.8, 4.4, 4.9, 5.3];

function searchRows(after: boolean): QueryDay[] {
  const rows: QueryDay[] = [];
  const end = after ? AFTER_END : END;
  const prev = addDays(end, -28);
  const pastryRows = (to: string, bonus: number) =>
    PASTRIES.flatMap((p, i) =>
      spread(`${p} pune`, `${SITE}/menu/${p}`, to, 1000, PASTRY_CLICKS[i] + bonus, PASTRY_POSITIONS[i % 4]),
    );
  // After the title change, the pages that weren't changed moved 0.2 points.
  rows.push(...pastryRows(end, after ? 2 : 0), ...pastryRows(prev, 0));
  for (const to of [end, prev]) {
    rows.push(
      ...spread("maple crumb bakery", `${SITE}/`, to, 900, 360, 1.1),
      ...spread("maple crumb", `${SITE}/`, to, 300, 110, 1.3),
      ...spread("birthday cake pune", `${SITE}/`, to, 1100, 4, 24),
      ...spread("birthday cake delivery pune", `${SITE}/`, to, 500, 1, 24.5),
      ...spread("custom birthday cake", `${SITE}/`, to, 300, 0, 26),
    );
  }
  if (after) {
    rows.push(...spread("eggless chocolate cake pune", CAKE_PAGE, end, 2400, 110, 4.0));
    rows.push(...spread("eggless chocolate cake pune", CAKE_PAGE, prev, 2400, 41, 4.2));
    rows.push(...spread("how to store sourdough", SOURDOUGH_PAGE, end, 4000, 150, 7.6));
  } else {
    rows.push(...spread("eggless chocolate cake pune", CAKE_PAGE, end, 2400, 41, 4.2));
    rows.push(...spread("eggless chocolate cake pune", CAKE_PAGE, prev, 2400, 40, 4.3));
    rows.push(...spread("how to store sourdough", SOURDOUGH_PAGE, end, 4000, 140, 7.8));
    rows.push(...spread("how to store sourdough", SOURDOUGH_PAGE, prev, 3600, 250, 6.9));
    // The same 28 days a year earlier (364 days back).
    rows.push(...spread("how to store sourdough", SOURDOUGH_PAGE, addDays(end, -364), 3000, 260, 3.1));
  }
  // Google may still change the last three days.
  rows.push(...spread("eggless chocolate cake pune", CAKE_PAGE, addDays(end, 3), 260, 2, 4.2, true, 3));
  return rows;
}

export const PROMPTS: AiPrompt[] = [
  ["e1", "best eggless cake shop in pune", "eggless bakery"],
  ["e2", "eggless cakes pune delivery", "eggless bakery"],
  ["e3", "eggless bakery near me pune", "eggless bakery"],
  ["e4", "which pune bakeries do eggless brownies", "eggless bakery"],
  ["e5", "eggless birthday cake pune", "eggless bakery"],
  ...Array.from({ length: 10 }, (_, i) => [`b${i + 1}`, `where to buy ${PASTRIES[i]} in pune`, "breads and pastries"]),
  ...Array.from({ length: 9 }, (_, i) => [`c${i + 1}`, `${PASTRIES[20 + i]} for a party in pune`, "cakes for occasions"]),
].map(([id, text, topic]) => ({ id, text, topic, source: "user" as const, approved: true }));

/** 24 prompts x 3 runs x 2 engines = 144 answers; 139 came back. */
function answers(): AiAnswer[] {
  const out: AiAnswer[] = [];
  const failed = new Set(["chatgpt:c1:0", "chatgpt:c2:0", "gemini:c3:0", "gemini:c4:1", "gemini:c5:2"]);
  // Which answers name the bakery: 7 of ChatGPT's 70, 12 of Gemini's 69, all on bread and pastry questions.
  const mentioned = new Set([
    ...["b1:0", "b1:1", "b2:0", "b3:2", "b5:1", "b7:0", "b9:2"].map((k) => "chatgpt:" + k),
    ...["b1:0", "b1:1", "b1:2", "b2:0", "b2:2", "b3:1", "b4:0", "b5:0", "b6:2", "b8:1", "b9:0", "b10:2"].map(
      (k) => "gemini:" + k,
    ),
  ]);
  // Eggless questions: a competitor cited in 9 of 30 answers, the food blog list in 11 of 30.
  const competitor = new Set([
    ...["e1:0", "e1:1", "e1:2"].map((k) => "chatgpt:" + k),
    ...["e1:0", "e1:1"].map((k) => "gemini:" + k),
    ...["e2:0", "e2:1"].map((k) => "chatgpt:" + k),
    ...["e2:0", "e2:2"].map((k) => "gemini:" + k),
  ]);
  const blog = new Set([
    ...["e1:0", "e1:2", "e2:1", "e3:0", "e4:1", "e5:0"].map((k) => "chatgpt:" + k),
    ...["e1:1", "e2:0", "e3:2", "e4:0", "e5:2"].map((k) => "gemini:" + k),
  ]);
  const dates = ["2026-11-09", "2026-11-16", "2026-11-23"];
  for (const engine of ["chatgpt", "gemini"] as AiEngine[])
    for (const p of PROMPTS)
      for (let run = 0; run < 3; run += 1) {
        const key = `${engine}:${p.id}:${run}`;
        const ok = !failed.has(key);
        const mention = ok && mentioned.has(key);
        const cited = [
          ...(mention ? [`${SITE}/`] : []),
          ...(ok && competitor.has(key) ? [`https://${COMPETITOR}/eggless`] : []),
          ...(ok && blog.has(key) ? [FOOD_BLOG_LIST] : []),
        ];
        out.push({
          promptId: p.id,
          engine,
          model: engine === "chatgpt" ? "gpt-search" : "gemini-flash",
          runAt: dates[run],
          location: "Pune, IN",
          ok,
          mentioned: mention,
          siteCited: mention,
          citedUrls: cited,
          competitorsMentioned: ok && competitor.has(key) ? ["Butter Bloom"] : [],
          competitorsCited: ok && competitor.has(key) ? ["Butter Bloom"] : [],
          text: ok ? "Answer text" : "",
        });
      }
  return out;
}

export const KEYWORDS: KeywordIdea[] = [
  {
    keyword: "birthday cake pune",
    country: "IN",
    language: "en",
    fetchedMonth: "2026-11",
    avgMonthlySearches: 2900,
    competition: "HIGH",
    bidLow: 12,
    bidHigh: 40,
    relevant: true,
    mappedPage: null,
  },
  {
    keyword: "eggless chocolate cake pune",
    country: "IN",
    language: "en",
    fetchedMonth: "2026-11",
    avgMonthlySearches: 880,
    competition: "MEDIUM",
    bidLow: 8,
    bidHigh: 25,
    relevant: true,
    mappedPage: CAKE_PAGE,
  },
];

const PROFILE: BusinessProfileField[] = [
  { key: "brand_name", label: "Brand", value: BRAND, status: "verified", evidenceUrl: `${SITE}/` },
  {
    key: "positioning",
    label: "Positioning",
    value: "Small-batch bakery in Pune for sourdough and eggless cakes",
    status: "verified",
    evidenceUrl: `${SITE}/`,
  },
  { key: "geography", label: "Area", value: "Pune", status: "verified", evidenceUrl: `${SITE}/` },
  { key: "conversion_goal", label: "Goal", value: "Cake orders", status: "assumed", evidenceUrl: null },
];

export function bakery(opts: { after?: boolean } = {}): Dataset {
  const after = !!opts.after;
  const asOf = after ? AFTER_AS_OF : AS_OF;
  return {
    site: {
      domain: "maplecrumb.example",
      brandName: BRAND,
      brandAliases: ["Maple Crumb"],
      competitors: [{ name: "Butter Bloom", domain: COMPETITOR }],
      country: "IN",
      language: "en",
      profile: PROFILE,
    },
    asOf,
    sources: [
      { source: "search_console", status: "connected", fetchedAt: asOf },
      { source: "google_ads", status: "connected", fetchedAt: asOf },
      { source: "crawl", status: "connected", fetchedAt: asOf },
      { source: "ai_sampling", status: "connected", fetchedAt: asOf },
      { source: "crux", status: "not_enough_data", reason: "Google has no real-visitor data for this site yet." },
    ],
    pages: [auditPage(`${SITE}/`, HOME_HTML), auditPage(CAKE_PAGE, CAKE_HTML)],
    queryDays: searchRows(after),
    keywords: KEYWORDS,
    prompts: PROMPTS,
    answers: after ? [] : answers(),
    aiReport: [],
    speed: null,
    speedStatus: "no_data",
    lab: [],
    listings: [],
  };
}

/** A copy with changes, for one rule's negative or positive case. */
export function bakeryWith(change: (d: Dataset) => void, opts: { after?: boolean } = {}): Dataset {
  const d = bakery(opts);
  change(d);
  return d;
}
