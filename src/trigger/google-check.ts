import { task } from "@trigger.dev/sdk";
import { adminClient } from "@/lib/store/admin";
import { ownsDomain } from "@/lib/ownership";
import { connection } from "@/lib/seo/console";
import { propertyFor } from "@/lib/engine/collect";
import { configured } from "@/lib/engine/sources/env";
import { fetchQueryDays } from "@/lib/engine/sources/searchConsole";
import { fetchKeywordIdeas } from "@/lib/engine/sources/googleAds";
import { addDays } from "@/lib/engine/stats";

// Operator-only diagnostic. No arbitrary properties or prompts. No workspace writes.
export const googleCheck = task({
  id: "check-stacksgpt-google",
  maxDuration: 90,
  retry: { maxAttempts: 1 },
  queue: { concurrencyLimit: 1 },
  run: async () => {
    const today = new Date().toISOString().slice(0, 10);
    const [search, planner] = await Promise.allSettled([checkSearch(today), checkPlanner()]);
    return {
      search: search.status === "fulfilled" ? search.value : { status: "request_failed" },
      planner: planner.status === "fulfilled" ? planner.value : { status: "request_failed" },
    };
  },
});

async function checkSearch(today: string) {
  const db = adminClient();
  if (!db) return { status: "missing_database_config" };
  const { data, error } = await db.from("seofonic_workspaces")
    .select("id,hostname,challenge,search:state->searchConsole").eq("hostname", "stacksgpt.com").single();
  if (error || !data) return { status: "workspace_unavailable" };
  if (!(await ownsDomain(data.hostname, data.challenge))) return { status: "dns_unverified" };
  const settings = data.search;
  if (settings != null && (typeof settings !== "object" || Array.isArray(settings) ||
    typeof settings.property !== "string")) return { status: "invalid_property" };
  const searchConsole = settings && typeof settings === "object" && !Array.isArray(settings) &&
    typeof settings.property === "string" ? { property: settings.property } : undefined;
  const property = propertyFor(data.hostname, { searchConsole }, process.env);
  if (!property) return { status: "invalid_property" };
  const token = await connection(data.id, property);
  if (!token && !configured("search_console")) return { status: "authorization_required" };
  const rows = await fetchQueryDays({
    property, domain: data.hostname, accessToken: token ?? undefined,
    serviceAccountJson: process.env.GOOGLE_SERVICE_ACCOUNT_JSON,
    from: addDays(today,-30), to: today, brandNames: ["StacksGPT"], maxRows: 25000,
  });
  return { status: "ok", rows: rows.length, finalRows: rows.filter(r => !r.provisional).length };
}

async function checkPlanner() {
  if (!configured("google_ads")) return { status: "missing_configuration" };
  const ideas = await fetchKeywordIdeas({
    country: "US", language: "en", seeds: ["small business website builder"], exact: true,
  });
  return { status: "ok", rows: ideas.length, estimates: ideas.filter(i => i.avgMonthlySearches !== null).length };
}
