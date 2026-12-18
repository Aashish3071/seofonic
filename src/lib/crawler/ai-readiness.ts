import type { CheerioAPI } from "cheerio";

/**
 * AI-readiness signals for a public website: which AI crawlers robots.txt lets
 * in, whether an llms.txt file exists, whether the page reads without
 * JavaScript and which schema.org entities the page declares.
 * Everything here is pure so it can be tested without the network.
 */

/** A text file fetched next to the audited page. `null` means the request failed. */
export type FetchedTextFile = {
  statusCode: number;
  contentType: string;
  text: string;
} | null;

export type CrawlerRole = "search" | "training";

/**
 * Crawlers that decide whether a site can be found and cited in AI answers
 * ("search") and crawlers that only collect model training data ("training").
 * Blocking a training crawler is a business choice and is reported, not scored.
 */
export const AI_CRAWLERS: { token: string; owner: string; role: CrawlerRole }[] = [
  { token: "Googlebot", owner: "Google Search and AI Overviews", role: "search" },
  { token: "Bingbot", owner: "Bing and Copilot", role: "search" },
  { token: "OAI-SearchBot", owner: "ChatGPT search", role: "search" },
  { token: "ChatGPT-User", owner: "ChatGPT browsing", role: "search" },
  { token: "Claude-SearchBot", owner: "Claude search", role: "search" },
  { token: "Claude-User", owner: "Claude browsing", role: "search" },
  { token: "PerplexityBot", owner: "Perplexity", role: "search" },
  { token: "Perplexity-User", owner: "Perplexity browsing", role: "search" },
  { token: "GPTBot", owner: "OpenAI training", role: "training" },
  { token: "ClaudeBot", owner: "Anthropic training", role: "training" },
  { token: "Google-Extended", owner: "Gemini training", role: "training" },
  { token: "Applebot-Extended", owner: "Apple training", role: "training" },
  { token: "CCBot", owner: "Common Crawl", role: "training" },
  { token: "meta-externalagent", owner: "Meta AI", role: "training" },
];

type RobotsRule = { allow: boolean; pattern: string };
type RobotsGroup = { agents: string[]; rules: RobotsRule[] };

/** Parses robots.txt into user-agent groups (RFC 9309). */
export function parseRobotsTxt(text: string): RobotsGroup[] {
  const groups: RobotsGroup[] = [];
  let current: RobotsGroup | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const sep = line.indexOf(":");
    if (sep < 1) continue;
    const key = line.slice(0, sep).trim().toLowerCase();
    const value = line.slice(sep + 1).trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      // An empty Disallow allows everything, so it adds no rule.
      if (current && value) current.rules.push({ allow: key === "allow", pattern: value });
    } else {
      lastWasAgent = false;
    }
  }
  return groups;
}

function patternMatches(pattern: string, path: string): boolean {
  const anchored = pattern.endsWith("$");
  const body = anchored ? pattern.slice(0, -1) : pattern;
  const regex = body
    .split("*")
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp("^" + regex + (anchored ? "$" : "")).test(path);
}

/**
 * Whether `token` may fetch `path`. The most specific matching rule wins and
 * Allow wins a tie. A crawler with no group of its own follows `*`.
 */
export function robotsAllows(groups: RobotsGroup[], token: string, path = "/"): boolean {
  const name = token.toLowerCase();
  let matched = groups.filter((g) => g.agents.includes(name));
  if (!matched.length) matched = groups.filter((g) => g.agents.includes("*"));
  let best: RobotsRule | null = null;
  for (const rule of matched.flatMap((g) => g.rules)) {
    if (!patternMatches(rule.pattern, path)) continue;
    if (
      !best ||
      rule.pattern.length > best.pattern.length ||
      (rule.pattern.length === best.pattern.length && rule.allow)
    )
      best = rule;
  }
  return best ? best.allow : true;
}

export type CrawlerAccess = {
  status: "pass" | "fail" | "unknown";
  evidence: string;
  blockedSearch: string[];
  blockedTraining: string[];
};

export function assessCrawlerAccess(robots: FetchedTextFile, path = "/"): CrawlerAccess {
  if (!robots || robots.statusCode >= 500 || robots.statusCode === 429)
    return {
      status: "unknown",
      evidence: robots
        ? `robots.txt returned HTTP ${robots.statusCode}; crawlers may treat the whole site as blocked until it loads.`
        : "robots.txt could not be fetched.",
      blockedSearch: [],
      blockedTraining: [],
    };
  // RFC 9309: an unavailable (4xx) robots.txt means no restrictions.
  const groups = robots.statusCode >= 400 ? [] : parseRobotsTxt(robots.text);
  const blocked = AI_CRAWLERS.filter((c) => !robotsAllows(groups, c.token, path));
  const blockedSearch = blocked.filter((c) => c.role === "search").map((c) => c.token);
  const blockedTraining = blocked.filter((c) => c.role === "training").map((c) => c.token);
  const parts = [
    robots.statusCode >= 400 ? `No robots.txt (HTTP ${robots.statusCode}), so every crawler is allowed.` : "",
    blockedSearch.length
      ? `Blocked AI search crawlers: ${blockedSearch.join(", ")}.`
      : "All checked AI search crawlers can reach this page.",
    blockedTraining.length
      ? `Blocked training-only crawlers (your choice, not scored): ${blockedTraining.join(", ")}.`
      : "Training-only crawlers are allowed.",
  ].filter(Boolean);
  return {
    status: blockedSearch.length ? "fail" : "pass",
    evidence: parts.join(" "),
    blockedSearch,
    blockedTraining,
  };
}

export type LlmsTxt = { status: "pass" | "fail" | "unknown"; evidence: string };

export function assessLlmsTxt(file: FetchedTextFile): LlmsTxt {
  if (!file || file.statusCode >= 500)
    return { status: "unknown", evidence: "llms.txt could not be checked." };
  if (file.statusCode >= 400)
    return { status: "fail", evidence: `No /llms.txt (HTTP ${file.statusCode}).` };
  const text = file.text.trim();
  // A site that answers every path with its HTML page has no real llms.txt.
  if (/html/i.test(file.contentType) || /^<(!doctype|html)/i.test(text))
    return { status: "fail", evidence: "/llms.txt returns an HTML page, not a Markdown file." };
  if (!/^#\s+\S/m.test(text))
    return {
      status: "fail",
      evidence: "/llms.txt exists but has no Markdown H1 title naming the site.",
    };
  const links = (text.match(/\]\(https?:\/\/[^)]+\)/g) ?? []).length;
  return {
    status: "pass",
    evidence: `/llms.txt found (${text.length} characters, ${links} links).`,
  };
}

/** Text a crawler sees when it does not run JavaScript. */
export function readableText($: CheerioAPI): string {
  const body = $("body").clone();
  body.find("script, style, noscript, template, svg").remove();
  return body.text().replace(/\s+/g, " ").trim();
}

export type NoJsRendering = {
  status: "pass" | "fail";
  evidence: string;
  words: number;
};

export const MIN_READABLE_WORDS = 80;

export function assessNoJsRendering($: CheerioAPI): NoJsRendering {
  const text = readableText($);
  const words = text ? text.split(" ").length : 0;
  const h1 = $("h1").first().text().trim();
  const shell = ["#root", "#__next", "#app", "#___gatsby", "#__nuxt"].find((sel) => {
    const el = $(sel).first();
    return el.length > 0 && !el.text().trim();
  });
  // A missing H1 has its own check, so it doesn't make the page count as
  // needing JavaScript when the words are already in the HTML.
  // A short, server-rendered contact page can already contain the answer.
  const shortPage = h1 && words >= 20 && $("main").find("p, address, a[href^='mailto:'], a[href^='tel:']")
    .toArray().some((node) => $(node).text().trim().length >= 12);
  const ok = !shell && (words >= MIN_READABLE_WORDS || shortPage);
  const notes = [
    `${words} words of readable text in the HTML before JavaScript runs`,
    h1 ? "H1 present" : "no H1 in the HTML (see the heading check)",
    shell ? `empty app container ${shell}` : "",
  ].filter(Boolean);
  return { status: ok ? "pass" : "fail", evidence: notes.join("; ") + ".", words };
}

export type SchemaSummary = {
  blocks: number;
  invalidBlocks: number;
  types: string[];
  entityType: string | null;
  entityHasSameAs: boolean;
};

// LocalBusiness subtypes whose names don't end in a word the pattern below catches.
const LOCAL_TYPES =
  "Bakery|CafeOrCoffeeShop|BarOrPub|Brewery|Winery|IceCreamShop|FastFoodRestaurant|FoodEstablishment|Dentist|Physician|Optician|Pharmacy|Hospital|Hotel|Motel|Hostel|Resort|LodgingBusiness|Plumber|Electrician|Locksmith|RoofingContractor|GeneralContractor|HVACBusiness|HousePainter|MovingCompany|Attorney|Notary|LegalService|AutoRepair|AutoDealer|BeautySalon|HairSalon|NailSalon|DaySpa|HealthClub|ExerciseGym|SportsActivityLocation|ChildCare|Preschool|School|Library|Museum|Florist|RealEstateAgent|AccountingService|FinancialService|InsuranceAgency|TravelAgency";
const ENTITY_TYPE = new RegExp(
  `^(Organization|Corporation|NGO|Person|OnlineBusiness|OnlineStore|LocalBusiness|${LOCAL_TYPES}|\\w*(Organization|Business|Store|Restaurant|Agency|Service|Clinic|Practice|Office))$`,
);

function bareType(t: string) {
  return t.replace(/^https?:\/\/schema\.org\//i, "").replace(/^schema:/i, "");
}

/** Reads every JSON-LD block, including @graph entries and nested objects. */
export function summarizeSchema($: CheerioAPI): SchemaSummary {
  const types = new Set<string>();
  let invalidBlocks = 0;
  let entityType: string | null = null;
  let entityHasSameAs = false;
  const visit = (node: unknown, depth: number) => {
    if (depth > 8 || !node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const n of node) visit(n, depth + 1);
      return;
    }
    const obj = node as Record<string, unknown>;
    const raw = obj["@type"];
    const list = (Array.isArray(raw) ? raw : [raw]).filter(
      (t): t is string => typeof t === "string",
    );
    for (const t of list.map(bareType)) {
      types.add(t);
      if (ENTITY_TYPE.test(t) && t !== "Service" && (!entityType || (!entityHasSameAs && obj.sameAs))) {
        entityType = t;
        entityHasSameAs = Boolean(obj.sameAs);
      }
    }
    for (const value of Object.values(obj)) visit(value, depth + 1);
  };
  const scripts = $('script[type="application/ld+json"]');
  scripts.each((_, el) => {
    try {
      visit(JSON.parse($(el).text()), 0);
    } catch {
      invalidBlocks += 1;
    }
  });
  return {
    blocks: scripts.length,
    invalidBlocks,
    types: [...types].sort(),
    entityType,
    entityHasSameAs,
  };
}
