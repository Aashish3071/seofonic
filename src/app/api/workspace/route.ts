import { evaluateArticleQa } from "@/lib/content/qa";
import { NextResponse } from "next/server";
import { z } from "zod";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import type { ArticleState, TaskLifecycleState } from "@/lib/types";

const PatchWorkspaceSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_agent_mode"),
    agentMode: z.enum(["advisory", "supervised", "autonomous"]),
  }),
  z.object({
    action: z.literal("update_profile_field"),
    key: z.string().max(100),
    value: z.string().trim().min(1).max(1000),
    status: z.enum(["verified", "assumed"]),
  }),
  z.object({
    action: z.literal("transition_task"),
    taskId: z.string(),
    lifecycle: z.enum([
      "discovered",
      "analyzed",
      "awaiting_approval",
      "queued",
      "executed_verified",
      "monitoring",
      "rejected",
      "failed_retry",
      "cancelled",
      "rollback",
    ]),
  }),
  z.object({
    action: z.literal("update_task"),
    taskId: z.string().max(100),
    owner: z.string().trim().min(1).max(80).optional(),
    dueDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((d) => !Number.isNaN(Date.parse(d)))
      .optional(),
  }),
  z.object({
    action: z.literal("transition_article"),
    articleId: z.string(),
    state: z.enum([
      "discovered",
      "researched",
      "drafting",
      "QA",
      "pending approval",
      "scheduled",
      "published",
      "failed",
      "archived",
    ]),
  }),
  z.object({
    action: z.literal("toggle_integration"),
    integrationId: z.enum([
      "google_ads",
      "search_console",
      "wordpress",
      "ga4",
      "llm_gateway",
    ]),
  }),
]);

export async function GET(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const state = row.state;
  return NextResponse.json(state);
}

export async function PATCH(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const body = await request.json();
  const parsed = PatchWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workspace update payload." },
      { status: 400 },
    );
  }

  const state = row.state;
  const payload = parsed.data;

  if (payload.action === "set_agent_mode") {
    state.agentMode = payload.agentMode;
  } else if (payload.action === "update_profile_field") {
    if (payload.key === "brand_name") state.organizationName = payload.value;
    if (payload.key === "geography") state.marketLocale = payload.value;
    state.businessProfile = state.businessProfile.map((field) =>
      field.key === payload.key
        ? { ...field, value: payload.value, status: payload.status }
        : field,
    );
  } else if (payload.action === "transition_task") {
    state.tasks = state.tasks.map((task) =>
      task.id === payload.taskId
        ? { ...task, lifecycle: payload.lifecycle as TaskLifecycleState }
        : task,
    );
  } else if (payload.action === "update_task") {
    if (!state.tasks.some((task) => task.id === payload.taskId))
      return NextResponse.json({ error: "Task not found." }, { status: 404 });
    state.tasks = state.tasks.map((task) =>
      task.id === payload.taskId
        ? {
            ...task,
            ...(payload.owner ? { owner: payload.owner } : {}),
            ...(payload.dueDate ? { dueDate: payload.dueDate } : {}),
          }
        : task,
    );
  } else if (payload.action === "transition_article") {
    const target = state.articles.find((a) => a.id === payload.articleId);
    if (!target) {
      return NextResponse.json(
        { error: "Article not found." },
        { status: 404 },
      );
    }
    // Score the saved draft again, so a draft scored by the old fixed values can't pass on them.
    const qa = evaluateArticleQa(target);
    if (
      (payload.state === "scheduled" || payload.state === "published") &&
      !qa.passed
    ) {
      return NextResponse.json(
        {
          error: `QA Gate blocked transition: score ${qa.weightedScore}/100 or hard failures present.`,
        },
        { status: 422 },
      );
    }
    state.articles = state.articles.map((article) =>
      article.id === payload.articleId
        ? {
            ...article,
            state: payload.state as ArticleState,
            wordpressStatus:
              payload.state === "published"
                ? "publish"
                : payload.state === "scheduled"
                  ? "scheduled"
                  : article.wordpressStatus,
            wordpressPostId:
              payload.state === "published" && !article.wordpressPostId
                ? 4821
                : article.wordpressPostId,
            updatedAt: new Date().toISOString(),
          }
        : article,
    );
  } else if (payload.action === "toggle_integration") {
    state.integrations = state.integrations.map((item) =>
      item.id === payload.integrationId
        ? {
            ...item,
            connected: !item.connected,
            lastSyncedAt: !item.connected
              ? new Date().toISOString()
              : item.lastSyncedAt,
          }
        : item,
    );
  }

  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json(state);
}
