/**
 * PRD FR-017: what Seofonic may do on its own in each agent mode.
 *
 * - Advisory: read and recommend. Seofonic checks, analyses, drafts and
 *   suggests inside the workspace, but sends nothing to the user's website.
 *   People post articles by hand and confirm the live page.
 * - Supervised (the default): every write to the website follows a person's
 *   approval. An approved article goes out when a person presses Publish, or
 *   on its date, by webhook or through the connected site builder.
 * - Autonomous: as supervised, plus the low-risk actions the owner has
 *   pre-authorized by name. Today that is one: publishing an article that
 *   passes every check on its planned date without a per-article approval.
 *
 * In every mode, taking a post down needs its own confirmation, and Seofonic
 * never changes redirects, canonical tags, robots rules or deletes pages.
 * Those stay tasks for a person. The rules are enforced here, on the server,
 * at the point each action happens, never by the assistant's prompt.
 */
import { sendsToSite } from "@/lib/content/destination";
import type { AgentMode, AgentSettings, ArticleRecord, WorkspaceState } from "@/lib/types";

export const AGENT_MODES: AgentMode[] = ["advisory", "supervised", "autonomous"];
export const DEFAULT_MODE: AgentMode = "supervised";

export const MODE_LABELS: Record<AgentMode, string> = {
  advisory: "Advisory",
  supervised: "Supervised",
  autonomous: "Autonomous",
};

/** One line each, for the Settings page and the assistant. */
export const MODE_SUMMARY: Record<AgentMode, string> = {
  advisory:
    "Seofonic checks your site, analyses it, writes drafts and suggests fixes, but sends nothing to your website. You post articles yourself.",
  supervised:
    "Seofonic sends an article to your website only after a person approves it: when someone presses Publish, or on its date.",
  autonomous:
    "As supervised, plus the low-risk actions the owner ticks below. Anything not ticked still needs a person's approval.",
};

/** Everything Seofonic can do that changes something. */
export type AgentAction =
  /** Send an approved article to the website now, because a person pressed Publish. */
  | "publish_now"
  /** Send an approved article on its date, at the daily run. */
  | "publish_scheduled"
  /** Approve and send a passing article on its date with no person's approval. */
  | "auto_publish"
  /** Ask the website to take a live article down. */
  | "unpublish"
  /** Change redirects, canonical tags or robots rules, or delete a page. */
  | "high_risk_site_change";

export type Decision =
  | { allowed: true; needsConfirmation: boolean }
  | { allowed: false; reason: string };

const allow = (needsConfirmation = false): Decision => ({ allowed: true, needsConfirmation });
const deny = (reason: string): Decision => ({ allowed: false, reason });

/** The saved mode, or the default when it's missing or not one Seofonic knows. */
export function modeOf(state: Pick<WorkspaceState, "agentMode">): AgentMode {
  return AGENT_MODES.includes(state.agentMode) ? state.agentMode : DEFAULT_MODE;
}

/** Pre-authorizations count only in autonomous mode. */
export function preauthorized(state: Pick<WorkspaceState, "agentMode" | "agentSettings">) {
  return { autoPublish: modeOf(state) === "autonomous" && !!state.agentSettings?.autoPublish };
}

const ADVISORY_NO_SEND =
  "Seofonic is in advisory mode, so it sends nothing to your website. Post the article yourself and confirm the live page, or ask the owner to switch to supervised mode in Settings.";

/**
 * Why an article can't go out without a person, or null when it is low-risk
 * enough for a pre-authorized publish.
 */
export function autoPublishBlocker(a: ArticleRecord, today: string): string | null {
  if (a.state !== "pending approval") return "It isn’t ready: it has to pass its checks first.";
  if (a.approval) return "A person has already approved it.";
  if (!a.qa.passed || a.qa.hardFailures.length) return "It doesn’t pass every check.";
  if (a.qa.ymylReviewRequired) return "It covers health, legal or money topics, which need an expert’s review.";
  if (a.claimsToCheck?.length) return "It has sentences that a person had to check.";
  if (a.publication?.withdrawnAt) return "It was taken down before, so a person decides whether it goes back up.";
  if (!a.scheduledDate) return "It has no publish date.";
  if (a.scheduledDate > today) return "Its date hasn’t come yet.";
  return null;
}

export function decide(
  state: Pick<WorkspaceState, "agentMode" | "agentSettings" | "publishing">,
  action: AgentAction,
  ctx: { article?: ArticleRecord; today?: string; confirmed?: boolean } = {},
): Decision {
  const mode = modeOf(state);
  switch (action) {
    case "publish_now":
      if (mode === "advisory") return deny(ADVISORY_NO_SEND);
      if (ctx.article && !ctx.article.approval) return deny("Approve the article before publishing it.");
      return allow();
    case "publish_scheduled":
      if (mode === "advisory") return deny(ADVISORY_NO_SEND);
      if (ctx.article && !ctx.article.approval) return deny("Approve the article before it can go out on its date.");
      return allow();
    case "auto_publish": {
      if (mode !== "autonomous") return deny("Only autonomous mode publishes without a person’s approval.");
      if (!state.agentSettings?.autoPublish) return deny("The owner hasn’t pre-authorized publishing without approval.");
      if (!sendsToSite(state.publishing))
        return deny("Publishing on its own needs a connected site or a webhook address under “Where articles go”.");
      if (ctx.article) {
        const blocker = autoPublishBlocker(ctx.article, ctx.today ?? new Date().toISOString().slice(0, 10));
        if (blocker) return deny(blocker);
      }
      return allow();
    }
    case "unpublish":
      if (mode === "advisory")
        return deny(
          "Seofonic is in advisory mode, so it sends nothing to your website. Take the post down on your site, then mark it as taken down.",
        );
      // Taking a post down is a deletion: it always needs its own yes.
      if (!ctx.confirmed) return deny("Taking a live article down needs a separate confirmation.");
      return allow(true);
    case "high_risk_site_change":
      return deny(
        "Seofonic doesn’t change redirects, canonical tags or robots rules, or delete pages, in any mode. Make the change on your site after reviewing it.",
      );
  }
}

/** The settings an owner saves, checked and stamped. */
export function agentSettingsFor(
  mode: AgentMode,
  input: { autoPublish?: boolean },
  by: string,
  now: Date,
): AgentSettings {
  return { autoPublish: mode === "autonomous" && !!input.autoPublish, setBy: by, setAt: now.toISOString() };
}

/** What the assistant is told about the mode, so it describes it truthfully. */
export function modeBrief(state: Pick<WorkspaceState, "agentMode" | "agentSettings">) {
  const mode = modeOf(state);
  return {
    mode: MODE_LABELS[mode],
    whatSeofonicMayDo: MODE_SUMMARY[mode],
    preauthorized: preauthorized(state).autoPublish
      ? ["Publish articles that pass every check on their planned date without a person’s approval"]
      : [],
    alwaysNeedsAPerson: [
      "Taking a live article down",
      "Changing redirects, canonical tags or robots rules, or deleting pages",
    ],
    assistantCanChangeThings: false,
  };
}
