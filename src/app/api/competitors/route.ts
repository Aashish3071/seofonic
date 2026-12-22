import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { z } from "zod";
import { countryOf, pagesFor } from "@/lib/engine/collect";
import { GEO } from "@/lib/engine/sources/googleAds";
import { hostOf } from "@/lib/engine/text";
import {
  COMPETITOR_LIMIT,
  compareSites,
  competitorDomain,
  failedComparison,
  isCompetitor,
} from "@/lib/competitors/compare";
import { CompetitorReadError, readCompetitor } from "@/lib/competitors/crawl";
import { buildSerpCheck, serpConfigured, serpKeywords, topResults } from "@/lib/competitors/serp";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import type { Competitor } from "@/lib/types";

// A competitor check reads up to 15 pages, four at a time; a search results
// check makes up to five lookups at once.
export const maxDuration = 60;

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add"),
    domain: z.string().max(300),
    name: z.string().trim().max(80).optional(),
    type: z.enum(["business", "serp"]).default("business"),
    source: z.enum(["user", "serp_check"]).default("user"),
  }),
  z.object({ action: z.literal("update"), id: z.string().max(80), name: z.string().trim().max(80).optional(), type: z.enum(["business", "serp"]).optional() }),
  z.object({ action: z.literal("remove"), id: z.string().max(80) }),
  z.object({ action: z.literal("compare"), id: z.string().max(80) }),
  z.object({ action: z.literal("serp"), country: z.string().max(4).optional() }),
]);

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const done = (state: { competitors: Competitor[]; serpCheck?: unknown }) =>
  NextResponse.json(
    { competitors: state.competitors, serpCheck: state.serpCheck ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );

/**
 * Competitors (PRD FR-006): add, rename, remove, compare one competitor's
 * pages with this website's, and check who ranks for the saved keywords.
 */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("That request couldn’t be read. Reload the page and try again.");
  const body = parsed.data;
  const list = (row.state.competitors ?? []).filter(isCompetitor);
  row.state.competitors = list;

  if (body.action === "add") {
    const checked = competitorDomain(body.domain, row.hostname);
    if ("error" in checked) return fail(checked.error);
    if (list.some((c) => c.domain === checked.domain)) return fail("That competitor is already on your list.", 409);
    if (list.length >= COMPETITOR_LIMIT)
      return fail(`You can track up to ${COMPETITOR_LIMIT} competitors. Remove one to add another.`, 409);
    list.push({
      id: "cmp-" + crypto.randomUUID().slice(0, 8),
      domain: checked.domain,
      name: body.name || checked.domain,
      type: body.type,
      source: body.source,
      addedAt: new Date().toISOString(),
      addedBy: row.actor,
    });
    const conflict = await saveWorkspaceState(row);
    return conflict ?? done(row.state);
  }

  if (body.action === "update" || body.action === "remove") {
    const c = list.find((x) => x.id === body.id);
    if (!c) return fail("That competitor isn’t on your list any more. Reload the page.", 404);
    if (body.action === "remove") row.state.competitors = list.filter((x) => x.id !== c.id);
    else {
      if (body.name !== undefined) c.name = body.name || c.domain;
      if (body.type) c.type = body.type;
    }
    const conflict = await saveWorkspaceState(row);
    return conflict ?? done(row.state);
  }

  if (body.action === "compare") {
    const c = list.find((x) => x.id === body.id);
    if (!c) return fail("That competitor isn’t on your list any more. Reload the page.", 404);
    const limited = await reserve(row.id, "competitors");
    if (limited) return limited;
    let comparison;
    try {
      const read = await readCompetitor(c.domain, { budgetMs: 35_000 });
      comparison = compareSites(c, read.pages, pagesFor(row.state), {
        checkedAt: new Date().toISOString(),
        startUrl: read.startUrl,
        pagesFound: read.found,
        pagesSkipped: read.skipped,
      });
    } catch (e) {
      const why =
        e instanceof CompetitorReadError
          ? e.message
          : `Their home page couldn’t be read${e instanceof Error && e.message ? ": " + e.message : "."}`;
      console.error("seo.competitor_check_failed", { workspaceId: row.id });
      comparison = failedComparison(why);
    }
    // The check takes a while: save onto the workspace as it is now.
    const fresh = await access(request);
    if (fresh instanceof Response) return fresh;
    fresh.state.competitors = (fresh.state.competitors ?? []).filter(isCompetitor);
    const target = fresh.state.competitors.find((x) => x.id === c.id);
    if (!target) return fail("That competitor was removed while it was being checked.", 404);
    target.comparison = comparison;
    const conflict = await saveWorkspaceState(fresh);
    return conflict ?? done(fresh.state);
  }

  // action === "serp"
  if (!serpConfigured())
    return fail(
      "Checking who ranks for your keywords needs a licensed search results source. Add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD in Vercel to switch it on.",
      503,
    );
  const country = (body.country || row.state.discovery?.country || countryOf(row.state.marketLocale)).toUpperCase();
  if (!Object.hasOwn(GEO, country)) return fail("Choose the market your customers search in.");
  const keywords = serpKeywords(row.state.keywords ?? []);
  if (!keywords.length) return fail("Save a few keywords first. Seofonic looks up who ranks for them.");
  const limited = await reserve(row.id, "competitors");
  if (limited) return limited;
  const looked = await Promise.all(
    keywords.map(async (keyword) => {
      try {
        return { keyword, results: await topResults(keyword, country) };
      } catch (e) {
        return { keyword, error: e instanceof Error ? e.message : "The lookup failed." };
      }
    }),
  );
  if (looked.every((l) => !l.results)) {
    console.error("seo.serp_check_failed", { workspaceId: row.id });
    return fail(looked[0]?.error ?? "The search results lookup failed. Try again later.", 502);
  }
  const fresh = await access(request);
  if (fresh instanceof Response) return fresh;
  fresh.state.competitors = (fresh.state.competitors ?? []).filter(isCompetitor);
  fresh.state.serpCheck = buildSerpCheck(hostOf(fresh.state.websiteDomain) || fresh.hostname, country, looked);
  const conflict = await saveWorkspaceState(fresh);
  return conflict ?? done(fresh.state);
}
