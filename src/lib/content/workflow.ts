/**
 * PRD FR-011: the editorial workflow. Pure changes to the workspace state,
 * so the API routes stay thin and the rules can be tested.
 *
 * An article moves: researched (brief only) -> drafting -> QA (problems) or
 * pending approval (passes) -> approved by a person -> scheduled (sent by
 * webhook on its date) or published. Any edit clears approval. Only the
 * publish route marks an article published, and only with proof.
 */
import { sendsToSite } from "./destination";
import type { ArticleRecord, ArticleState, PlanItem, WorkspaceState } from "@/lib/types";
import { reviewArticle, slugify, withVersion } from "./articles";
import { addDays, buildPlan, day, intentOf } from "./plan";
import { briefFromData } from "./ai";
import { autoPublishBlocker, decide } from "@/lib/agent/modes";

export { articleStatus } from "./labels";

export class WorkflowError extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}

export interface Ctx {
  now: Date;
  actor: string;
  newId: () => string;
}

const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

function findArticle(state: WorkspaceState, id: string): ArticleRecord {
  const a = state.articles.find((x) => x.id === id);
  if (!a) throw new WorkflowError("Article not found.", 404);
  return a;
}

function putArticle(state: WorkspaceState, article: ArticleRecord) {
  state.articles = state.articles.map((a) => (a.id === article.id ? article : a));
}

function findItem(state: WorkspaceState, id: string): PlanItem {
  const item = state.contentPlan?.items.find((i) => i.id === id);
  if (!item) throw new WorkflowError("Plan item not found.", 404);
  return item;
}

function putItem(state: WorkspaceState, item: PlanItem) {
  if (!state.contentPlan) return;
  state.contentPlan = {
    ...state.contentPlan,
    items: state.contentPlan.items
      .map((i) => (i.id === item.id ? item : i))
      .sort((a, b) => a.publishDate.localeCompare(b.publishDate)),
  };
}

/** The state an article is in after a check, unless it's archived or live. */
function stateAfterReview(a: ArticleRecord): ArticleState {
  if (a.state === "archived") return "archived";
  if (!a.bodyMarkdown.trim()) return "researched";
  return a.qa.passed ? "pending approval" : "QA";
}

export function blankArticle(
  state: WorkspaceState,
  ctx: Ctx,
  input: { topic: string; intent?: ArticleRecord["intent"]; source?: PlanItem["source"]; planItemId?: string; date?: string | null },
): ArticleRecord {
  const topic = input.topic.trim();
  const intent = input.intent ?? intentOf(topic);
  const brief = briefFromData(state, topic, intent, input.source, ctx.now);
  const base: ArticleRecord = {
    id: ctx.newId(),
    title: topic.charAt(0).toUpperCase() + topic.slice(1),
    seoTitle: "",
    metaDescription: "",
    slug: slugify(topic),
    primaryKeyword: topic,
    secondaryKeywords: brief.relatedSearches.slice(0, 5),
    intent,
    state: "researched",
    wordCount: 0,
    scheduledDate: input.date ?? null,
    wordpressPostId: null,
    wordpressStatus: "none",
    qa: {
      factualEvidence: null,
      intent: null,
      originality: null,
      relevance: 0,
      readability: null,
      onPageSeo: 0,
      weightedScore: 0,
      passed: false,
      hardFailures: [],
      ymylReviewRequired: false,
    },
    // The user's own pages the brief draws on are the draft's sources.
    sources: brief.internalLinks.map((l) => l.url),
    bodyMarkdown: "",
    updatedAt: ctx.now.toISOString(),
    planItemId: input.planItemId,
    brief,
    versions: [],
  };
  return reviewArticle(state, base);
}

export type ContentAction =
  | { action: "build_plan" }
  | { action: "add_plan_item"; topic: string; publishDate: string }
  | { action: "update_plan_item"; itemId: string; topic?: string; publishDate?: string; status?: "planned" | "skipped" }
  | { action: "remove_plan_item"; itemId: string }
  | { action: "start_article"; itemId?: string; topic?: string }
  | {
      action: "save_article";
      articleId: string;
      title: string;
      seoTitle: string;
      metaDescription: string;
      slug: string;
      bodyMarkdown: string;
      sources: string[];
      note?: string;
    }
  | { action: "restore_version"; articleId: string; index: number }
  | { action: "confirm_claims"; articleId: string }
  | { action: "approve"; articleId: string }
  | { action: "withdraw_approval"; articleId: string }
  | { action: "set_date"; articleId: string; date: string | null }
  | { action: "archive"; articleId: string }
  | { action: "restore"; articleId: string };

/** Applies one action to the state in place. Throws WorkflowError when it isn't allowed. */
export function applyContentAction(state: WorkspaceState, a: ContentAction, ctx: Ctx): void {
  const at = ctx.now.toISOString();
  switch (a.action) {
    case "build_plan": {
      state.contentPlan = buildPlan(state, ctx.now, ctx.newId);
      return;
    }
    case "add_plan_item": {
      if (!isDate(a.publishDate)) throw new WorkflowError("Pick a valid date.");
      const plan = state.contentPlan ?? buildEmptyPlan(ctx.now);
      const item: PlanItem = {
        id: ctx.newId(),
        topic: a.topic.trim(),
        primaryKeyword: a.topic.trim(),
        intent: intentOf(a.topic),
        source: { kind: "user", why: `${ctx.actor} added this topic.` },
        publishDate: a.publishDate,
        status: "planned",
      };
      state.contentPlan = {
        ...plan,
        items: [...plan.items, item].sort((x, y) => x.publishDate.localeCompare(y.publishDate)),
      };
      return;
    }
    case "update_plan_item": {
      const item = findItem(state, a.itemId);
      if (a.publishDate !== undefined && !isDate(a.publishDate)) throw new WorkflowError("Pick a valid date.");
      const next: PlanItem = {
        ...item,
        ...(a.topic?.trim() && !item.articleId ? { topic: a.topic.trim(), primaryKeyword: a.topic.trim() } : {}),
        ...(a.publishDate ? { publishDate: a.publishDate } : {}),
        ...(a.status && item.status !== "done" && item.status !== "writing" ? { status: a.status } : {}),
      };
      putItem(state, next);
      // Moving the plan date moves the article's date too, unless it's live.
      if (a.publishDate && item.articleId) {
        const art = state.articles.find((x) => x.id === item.articleId);
        if (art && art.state !== "published") putArticle(state, { ...art, scheduledDate: a.publishDate, updatedAt: at });
      }
      return;
    }
    case "remove_plan_item": {
      const item = findItem(state, a.itemId);
      if (item.articleId) throw new WorkflowError("This topic has an article. Archive the article instead.");
      state.contentPlan = { ...state.contentPlan!, items: state.contentPlan!.items.filter((i) => i.id !== item.id) };
      return;
    }
    case "start_article": {
      const item = a.itemId ? findItem(state, a.itemId) : null;
      if (item?.articleId) throw new WorkflowError("This topic already has an article.", 409);
      const topic = item?.topic ?? a.topic?.trim();
      if (!topic) throw new WorkflowError("Give the article a topic.");
      const article = blankArticle(state, ctx, {
        topic,
        intent: item?.intent,
        source: item?.source,
        planItemId: item?.id,
        date: item?.publishDate ?? null,
      });
      state.articles = [article, ...state.articles];
      if (item) putItem(state, { ...item, status: "writing", articleId: article.id });
      return;
    }
    case "save_article": {
      const old = findArticle(state, a.articleId);
      if (old.state === "archived") throw new WorkflowError("Restore the article before editing it.");
      const changed =
        old.title !== a.title ||
        old.seoTitle !== a.seoTitle ||
        old.metaDescription !== a.metaDescription ||
        old.bodyMarkdown !== a.bodyMarkdown ||
        old.slug !== a.slug ||
        old.sources.join("\n") !== a.sources.join("\n");
      if (!changed) return;
      const kept = old.bodyMarkdown !== a.bodyMarkdown ? withVersion(old, old.draftedBy ?? "Earlier version", "Before an edit", at) : old;
      const next = reviewArticle(state, {
        ...kept,
        title: a.title.trim(),
        seoTitle: a.seoTitle.trim(),
        metaDescription: a.metaDescription.trim(),
        slug: slugify(a.slug || a.title),
        bodyMarkdown: a.bodyMarkdown,
        sources: a.sources.map((s) => s.trim()).filter(Boolean),
        draftedBy: old.bodyMarkdown !== a.bodyMarkdown ? `Edited by ${ctx.actor}` : old.draftedBy,
        approval: undefined,
        updatedAt: at,
      });
      putArticle(state, { ...next, state: stateAfterReview(next) });
      return;
    }
    case "restore_version": {
      const old = findArticle(state, a.articleId);
      const v = old.versions?.[a.index];
      if (!v) throw new WorkflowError("That version isn’t saved any more.", 404);
      const kept = withVersion(old, old.draftedBy ?? "Earlier version", "Before restoring an older version", at);
      const next = reviewArticle(state, {
        ...kept,
        title: v.title,
        seoTitle: v.seoTitle,
        metaDescription: v.metaDescription,
        bodyMarkdown: v.bodyMarkdown,
        draftedBy: `${v.by}, restored by ${ctx.actor}`,
        approval: undefined,
        updatedAt: at,
      });
      putArticle(state, { ...next, state: stateAfterReview(next) });
      return;
    }
    case "confirm_claims": {
      const old = findArticle(state, a.articleId);
      if (!old.claimsToCheck?.length) return;
      const next = reviewArticle(state, { ...old, claimsCheckedBy: { by: ctx.actor, at }, updatedAt: at });
      putArticle(state, { ...next, state: stateAfterReview(next) });
      return;
    }
    case "approve": {
      const old = findArticle(state, a.articleId);
      if (old.state === "archived") throw new WorkflowError("Restore the article before approving it.");
      const next = reviewArticle(state, old);
      if (!next.qa.passed)
        throw new WorkflowError(
          next.qa.hardFailures[0] ?? `The checks score is ${next.qa.weightedScore} out of 100; it needs 85 to approve.`,
        );
      const approved: ArticleRecord = { ...next, approval: { by: ctx.actor, at }, updatedAt: at };
      putArticle(state, { ...approved, state: scheduledOrReady(state, approved, ctx.now) });
      return;
    }
    case "withdraw_approval": {
      const old = findArticle(state, a.articleId);
      if (old.state === "published") throw new WorkflowError("This article is live. Take it down first.");
      putArticle(state, { ...old, approval: undefined, state: stateAfterReview(old), updatedAt: at });
      return;
    }
    case "set_date": {
      const old = findArticle(state, a.articleId);
      if (a.date !== null && !isDate(a.date)) throw new WorkflowError("Pick a valid date.");
      const next = { ...old, scheduledDate: a.date, updatedAt: at };
      if (old.state === "scheduled" || old.state === "pending approval" || old.state === "failed")
        next.state = next.approval ? scheduledOrReady(state, next, ctx.now) : old.state;
      putArticle(state, next);
      if (old.planItemId && a.date) {
        const item = state.contentPlan?.items.find((i) => i.id === old.planItemId);
        if (item) putItem(state, { ...item, publishDate: a.date });
      }
      return;
    }
    case "archive": {
      const old = findArticle(state, a.articleId);
      if (old.state === "published") throw new WorkflowError("This article is live. Take it down before archiving it.");
      putArticle(state, { ...old, state: "archived", approval: undefined, updatedAt: at });
      if (old.planItemId) {
        const item = state.contentPlan?.items.find((i) => i.id === old.planItemId);
        if (item) putItem(state, { ...item, status: "skipped" });
      }
      return;
    }
    case "restore": {
      const old = findArticle(state, a.articleId);
      if (old.state !== "archived") return;
      const next = reviewArticle(state, { ...old, state: "drafting", updatedAt: at });
      putArticle(state, { ...next, state: stateAfterReview(next) });
      if (old.planItemId) {
        const item = state.contentPlan?.items.find((i) => i.id === old.planItemId);
        if (item) putItem(state, { ...item, status: "writing" });
      }
      return;
    }
  }
}

/**
 * Approved articles with a future date go out on that date, by webhook or
 * through the connected site builder. Without either, or with no date, they
 * wait for a person to publish.
 */
export function scheduledOrReady(state: WorkspaceState, a: ArticleRecord, now: Date): ArticleState {
  const webhook = sendsToSite(state.publishing);
  // In advisory mode nothing is sent, so an approved article waits for a person.
  if (!decide(state, "publish_scheduled", { article: a }).allowed) return "pending approval";
  return webhook && a.scheduledDate && a.scheduledDate > day(now) ? "scheduled" : "pending approval";
}

/**
 * After the mode changes: approved articles that are not live move between
 * scheduled and waiting, so nothing stays queued that the new mode forbids.
 */
export function applyModeToArticles(state: WorkspaceState, now: Date): void {
  const at = now.toISOString();
  for (const a of state.articles) {
    if (!a.approval || (a.state !== "scheduled" && a.state !== "pending approval")) continue;
    // An approval Seofonic gave under a pre-authorization ends with that pre-authorization.
    if (a.approval.auto && !decide(state, "auto_publish").allowed) {
      putArticle(state, { ...a, approval: undefined, state: "pending approval", updatedAt: at });
      continue;
    }
    if (a.state === "scheduled" && !decide(state, "publish_scheduled", { article: a }).allowed)
      putArticle(state, { ...a, state: "pending approval", updatedAt: at });
    else if (a.state === "pending approval" && scheduledOrReady(state, a, now) === "scheduled")
      putArticle(state, { ...a, state: "scheduled", updatedAt: at });
  }
}

/** The articles a pre-authorized publish may send today. */
export function autoPublishable(state: WorkspaceState, today: string): ArticleRecord[] {
  if (!decide(state, "auto_publish").allowed) return [];
  return state.articles.filter((a) => {
    if (autoPublishBlocker(a, today)) return false;
    // Re-checked now, in case the checks changed since the article was saved.
    return reviewArticle(state, a).qa.passed;
  });
}

/**
 * Approves an article on the owner's standing pre-authorization, so the
 * record shows who allowed it. Marked scheduled, so a failed send shows as
 * failed for a person to see.
 */
export function autoApprove(state: WorkspaceState, articleId: string, now: Date, today: string): ArticleRecord {
  const a = findArticle(state, articleId);
  const d = decide(state, "auto_publish", { article: a, today });
  if (!d.allowed) throw new WorkflowError(d.reason);
  const by = `Seofonic, pre-authorized by ${state.agentSettings?.setBy ?? "the owner"}`;
  // updatedAt stays as it was, so a send repeated after a lost save carries
  // the same delivery id and the site can ignore it.
  const next: ArticleRecord = { ...a, approval: { by, at: now.toISOString(), auto: true }, state: "scheduled" };
  putArticle(state, next);
  return next;
}

function buildEmptyPlan(now: Date) {
  const from = addDays(day(now), 1);
  return { createdAt: now.toISOString(), from, to: addDays(from, 29), items: [], basis: [] };
}

/** Records a successful publish on the article and its plan item. */
export function markPublished(
  state: WorkspaceState,
  articleId: string,
  publication: NonNullable<ArticleRecord["publication"]>,
): void {
  const old = findArticle(state, articleId);
  putArticle(state, {
    ...old,
    state: "published",
    publication,
    publishError: undefined,
    scheduledDate: old.scheduledDate ?? publication.at.slice(0, 10),
    updatedAt: publication.at,
  });
  if (old.planItemId) {
    const item = state.contentPlan?.items.find((i) => i.id === old.planItemId);
    if (item) putItem(state, { ...item, status: "done" });
  }
}

/** Records a failed publish attempt. A scheduled article shows as failed so a person sees it. */
export function markPublishFailed(state: WorkspaceState, articleId: string, message: string, at: string): void {
  const old = findArticle(state, articleId);
  putArticle(state, {
    ...old,
    state: old.state === "scheduled" ? "failed" : old.state,
    publishError: { at, message },
    updatedAt: at,
  });
}

/** Records that a live article was taken down. It needs approval again before it goes back up. */
export function markWithdrawn(state: WorkspaceState, articleId: string, at: string): void {
  const old = findArticle(state, articleId);
  if (!old.publication) return;
  const next = reviewArticle(state, {
    ...old,
    state: "drafting",
    approval: undefined,
    publication: { ...old.publication, withdrawnAt: at },
    updatedAt: at,
  });
  putArticle(state, { ...next, state: stateAfterReview(next) });
  if (old.planItemId) {
    const item = state.contentPlan?.items.find((i) => i.id === old.planItemId);
    if (item) putItem(state, { ...item, status: "writing" });
  }
}

/** Checks an article may be published now. */
export function assertPublishable(state: WorkspaceState, articleId: string): ArticleRecord {
  const a = findArticle(state, articleId);
  if (a.state === "archived") throw new WorkflowError("Restore the article first.");
  if (!a.approval) throw new WorkflowError("Approve the article before publishing it.");
  const checked = reviewArticle(state, a);
  if (!checked.qa.passed) throw new WorkflowError("The article no longer passes its checks. Open it and review the problems.");
  return checked;
}

export { findArticle, putArticle };
