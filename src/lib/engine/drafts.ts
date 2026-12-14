/**
 * Drafts for recommendations. Some are built by code from verified facts
 * (robots.txt lines, schema). Others are written by an AI model, and every
 * AI draft is checked before the user sees it: a draft that adds a number
 * the page doesn't contain is rejected, and after two failures the action
 * is shown without a draft.
 */
import { AI_CRAWLERS } from "@/lib/crawler/ai-readiness";
import type { Dataset } from "./model";
import { pageName, type Draft, type Recommendation } from "./recommend";
import { contentWords, pathOf } from "./text";

export const TITLE_LIMITS = { min: 25, max: 65 };
export const DESCRIPTION_LIMITS = { min: 70, max: 160 };

/** Numbers, prices and times in a text, normalised for comparison. */
export function numbersIn(text: string): string[] {
  return (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));
}

/** Every number in the draft must appear in the page or the verified profile. */
export function unsupportedNumbers(draft: string, sources: string[]): string[] {
  const allowed = new Set(sources.flatMap(numbersIn));
  return [...new Set(numbersIn(draft))].filter((n) => !allowed.has(n));
}

export interface TitleDraftCheck {
  ok: boolean;
  problems: string[];
  passed: string[];
}

export function checkTitleDraft(
  draft: { title: string; description: string },
  query: string,
  sources: string[],
): TitleDraftCheck {
  const problems: string[] = [];
  const passed: string[] = [];
  const t = draft.title.trim();
  const d = draft.description.trim();
  if (t.length < TITLE_LIMITS.min || t.length > TITLE_LIMITS.max)
    problems.push(`Title is ${t.length} characters; it needs ${TITLE_LIMITS.min} to ${TITLE_LIMITS.max}.`);
  else passed.push(`Title length ${t.length} characters`);
  if (d.length < DESCRIPTION_LIMITS.min || d.length > DESCRIPTION_LIMITS.max)
    problems.push(`Description is ${d.length} characters; it needs ${DESCRIPTION_LIMITS.min} to ${DESCRIPTION_LIMITS.max}.`);
  else passed.push(`Description length ${d.length} characters`);
  const missing = contentWords(query).filter(
    (w) => !contentWords(t + " " + d).includes(w),
  );
  if (missing.length) problems.push(`The search words ${missing.join(", ")} are missing.`);
  else passed.push("Contains every word of the search");
  const extra = unsupportedNumbers(t + " " + d, sources);
  if (extra.length) problems.push(`Adds numbers that aren’t on the page: ${extra.join(", ")}.`);
  else passed.push("Every number is on the page or in your profile");
  return { ok: !problems.length, problems, passed };
}

/** robots.txt lines that let the blocked AI search crawlers in. */
export function robotsDraft(blocked: string[]): Draft {
  const owners = new Map(AI_CRAWLERS.map((c) => [c.token, c.owner]));
  const content = blocked
    .map((token) => `# ${owners.get(token) ?? token} search\nUser-agent: ${token}\nAllow: /`)
    .join("\n\n");
  return {
    kind: "robots",
    content,
    byAi: false,
    label: "Add these lines to robots.txt, above any rule that blocks all crawlers",
    checks: ["Only AI search crawlers are allowed; training crawlers stay as you set them"],
  };
}

/** Organization or LocalBusiness JSON-LD, using only details marked verified. */
export function schemaDraft(data: Dataset): Draft | null {
  const verified = new Map(
    data.site.profile.filter((f) => f.status === "verified" && f.value.trim()).map((f) => [f.key, f.value.trim()]),
  );
  const name = data.site.brandName.trim();
  if (!name) return null;
  const address = verified.get("address");
  const node: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": address ? "LocalBusiness" : "Organization",
    name,
    url: "https://" + data.site.domain.replace(/^https?:\/\//, "").replace(/\/+$/, ""),
  };
  const description = verified.get("positioning");
  if (description) node.description = description;
  const area = verified.get("geography");
  if (area) node.areaServed = area;
  if (address) node.address = address;
  const phone = verified.get("phone");
  if (phone) node.telephone = phone;
  const hours = verified.get("opening_hours");
  if (hours) node.openingHours = hours;
  const sameAs = verified.get("same_as");
  if (sameAs) node.sameAs = sameAs.split(/[\s,]+/).filter(Boolean);
  const missing = ["address", "phone", "opening hours", "profile links"].filter(
    (_, i) => ![address, phone, hours, sameAs][i],
  );
  return {
    kind: "schema",
    content: `<script type="application/ld+json">\n${JSON.stringify(node, null, 2)}\n</script>`,
    byAi: false,
    label: missing.length
      ? `Built from your verified details. Add your ${missing.join(", ")} to your profile and Seofonic will include them.`
      : "Built from your verified details",
    checks: ["Uses only details marked verified in your profile"],
  };
}

/** Anything that can write text: an AI model in production, a stub in tests. */
export interface Writer {
  write(system: string, user: string): Promise<string | null>;
}

const SYSTEM =
  "You write search listings for a small business. Use only the facts given. Never add a number, price, time, award, rating or claim that isn't in the facts. Reply with JSON only.";

function sourcesFor(rec: Recommendation, data: Dataset): string[] {
  const audit = data.pages.find((a) => rec.page && pathOf(a.url) === pathOf(rec.page));
  return [
    audit?.signals?.text ?? "",
    audit?.pageSummary.title ?? "",
    audit?.pageSummary.metaDescription ?? "",
    data.site.brandName,
    ...data.site.profile.filter((f) => f.status === "verified").map((f) => f.value),
  ];
}

/** Title and description for T1, checked; up to two tries. */
export async function titleDescriptionDraft(
  rec: Recommendation,
  data: Dataset,
  writer: Writer,
): Promise<{ draft: Draft | null; note?: string }> {
  const sources = sourcesFor(rec, data);
  if (!sources[0])
    return { draft: null, note: "Run a website check on this page so the draft can use what it says." };
  const user = JSON.stringify({
    task: `Write a page title (${TITLE_LIMITS.min}-${TITLE_LIMITS.max} characters) and a meta description (${DESCRIPTION_LIMITS.min}-${DESCRIPTION_LIMITS.max} characters) for ${pageName(rec.page, data)} so it earns more clicks for the search "${rec.query}". Include every word of the search. End the title with the business name if it fits.`,
    business: data.site.brandName,
    facts: sources.filter(Boolean).join("\n").slice(0, 4000),
    reply: '{"title": "...", "description": "..."}',
  });
  let last: string[] = [];
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const raw = await writer.write(SYSTEM, user + (last.length ? `\nFix these problems: ${last.join(" ")}` : ""));
    if (!raw) return { draft: null, note: "Add an AI model key to get a draft title and description." };
    let parsed: { title?: unknown; description?: unknown };
    try {
      parsed = JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim());
    } catch {
      last = ["Reply with valid JSON."];
      continue;
    }
    if (typeof parsed.title !== "string" || typeof parsed.description !== "string") {
      last = ["Reply with a title and a description."];
      continue;
    }
    const check = checkTitleDraft({ title: parsed.title, description: parsed.description }, rec.query ?? "", sources);
    if (check.ok)
      return {
        draft: {
          kind: "title_description",
          content: JSON.stringify({ title: parsed.title.trim(), description: parsed.description.trim() }),
          byAi: true,
          label: "Draft by AI, check before publishing",
          checks: check.passed,
        },
      };
    last = check.problems;
  }
  return { draft: null, note: "The AI draft didn’t pass Seofonic’s checks twice, so no draft is shown. The action still stands." };
}

/** Adds drafts where they help. Never changes a number, score or order. */
export async function addDrafts(
  recs: Recommendation[],
  data: Dataset,
  writer: Writer | null,
): Promise<Recommendation[]> {
  const out: Recommendation[] = [];
  for (const rec of recs) {
    if (rec.status !== "open") {
      out.push(rec);
      continue;
    }
    if (rec.ruleId === "A1") {
      const blocked = data.pages.find((a) => a.signals?.blockedSearchCrawlers.length)?.signals?.blockedSearchCrawlers ?? [];
      out.push({ ...rec, draft: robotsDraft(blocked) });
    } else if (rec.ruleId === "A3") {
      const draft = schemaDraft(data);
      out.push({ ...rec, draft, draftNote: draft ? undefined : "Add your business name to your profile to get draft code." });
    } else if (rec.ruleId === "T1") {
      if (!writer) {
        out.push({ ...rec, draftNote: "Add an AI model key to get a draft title and description." });
        continue;
      }
      const { draft, note } = await titleDescriptionDraft(rec, data, writer);
      out.push({ ...rec, draft, draftNote: note });
    } else out.push(rec);
  }
  return out;
}
