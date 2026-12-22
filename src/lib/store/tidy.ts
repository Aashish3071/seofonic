/**
 * Clears made-up data out of a saved workspace when it is read, so older
 * websites show only what Seofonic measured or the user entered.
 *
 * - Business details the first website check filled with stand-in text,
 *   such as "Organic demo requests / free trial signups (verify with owner)",
 *   become empty, so the workspace asks for them.
 * - Search rows, suggested updates and connection toggles come only from
 *   the sample data of the first version: nothing in Seofonic fills them
 *   now, so whatever is left in them is emptied. Competitors keep only the
 *   ones the user added in this version; the sample rows are dropped.
 * - Tasks that didn't come from a website check (the sample approval queue)
 *   are dropped. Tasks from checks are kept as they are.
 * - Keyword scores are worked out again, so a phrase without monthly searches
 *   shows no score, and the content gap comes from the pages checked.
 */
import { visibleCrawl } from "@/lib/crawler/lifecycle";
import { workspaceOrigin } from "@/lib/site";
import { hostName } from "@/lib/answers";
import type { BusinessProfileField, WorkspaceState } from "@/lib/types";
import { pagesFor } from "@/lib/engine/collect";
import { rescoreKeyword } from "@/lib/keywords/engine";
import { modeOf } from "@/lib/agent/modes";
import { isCompetitor } from "@/lib/competitors/compare";

/** Stand-in text that older website checks saved as business details. */
export const STAND_IN_DETAILS = new Set([
  "Inferred from primary landing page",
  "Pending manual confirmation from product pages",
  "en-US (assumed default)",
  "Organic demo requests / free trial signups (verify with owner)",
]);

function tidyDetail(field: BusinessProfileField): BusinessProfileField {
  if (!STAND_IN_DETAILS.has(field.value.trim())) return field;
  return { ...field, value: "", status: "assumed", evidenceUrl: null };
}

export function tidyState<T extends WorkspaceState>(state: T, hostname = hostName(state?.websiteDomain ?? "")): T {
  if (!state || typeof state !== "object") return state;
  const pages = pagesFor(state);
  return {
    ...state,
    websiteDomain: hostname ? workspaceOrigin(hostname, state.websiteDomain) : state.websiteDomain,
    crawl: visibleCrawl(state.crawl),
    // A missing or unknown mode reads as the default, supervised.
    agentMode: modeOf(state),
    scans: state.scans?.filter((scan) => hostname && hostName(scan.project.domain) === hostname),
    businessProfile: (state.businessProfile ?? []).map(tidyDetail),
    keywords: (state.keywords ?? []).map((k) => rescoreKeyword(k, pages)),
    tasks: (state.tasks ?? []).filter((t) => !!t.sourceIssueId),
    competitors: (state.competitors ?? []).filter(isCompetitor),
    gscMetrics: [],
    recommendations: [],
    integrations: [],
  };
}
