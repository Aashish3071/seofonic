/** Plain labels for the content screens. Safe to import in the browser. */
import type { ArticleRecord, PlanItem } from "@/lib/types";

/** What an article is waiting on, in plain words, for the page. */
export function articleStatus(a: ArticleRecord): string {
  if (a.state === "archived") return "Archived";
  if (a.state === "published") return "Live";
  if (a.state === "failed") return "Publishing failed";
  if (a.state === "scheduled") return "Approved, goes out on its date";
  if (a.approval) return "Approved, ready to publish";
  if (a.state === "researched") return "Brief ready, no draft yet";
  if (a.state === "pending approval") return "Passed checks, waiting for approval";
  if (a.state === "QA") return "Needs changes before approval";
  return "Draft";
}

export const PLAN_SOURCE_LABEL: Record<PlanItem["source"]["kind"], string> = {
  action: "From your analysis",
  keyword: "From your keywords",
  user: "Added by you",
};

/** Shown wherever AI writing would be, when no AI key is set. */
export const AI_KEYS_NOTE =
  "AI writing is off because no AI key is set. Add FREEMODEL_API_KEY (or GEMINI_API_KEY or OPENAI_API_KEY) in Vercel’s environment variables and redeploy.";
