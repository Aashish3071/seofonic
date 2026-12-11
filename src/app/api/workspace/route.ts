import { NextResponse } from "next/server";
import { z } from "zod";
import { getWorkspaceState, saveWorkspaceState } from "@/lib/store/workspace";
import type { ArticleState, TaskLifecycleState } from "@/lib/types";

const PatchWorkspaceSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_agent_mode"),
    agentMode: z.enum(["advisory", "supervised", "autonomous"]),
  }),
  z.object({
    action: z.literal("update_profile_field"),
    key: z.string(),
    value: z.string().min(1),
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

export async function GET() {
  const state = await getWorkspaceState();
  return NextResponse.json(state);
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const parsed = PatchWorkspaceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workspace update payload." }, { status: 400 });
  }

  const state = await getWorkspaceState();
  const payload = parsed.data;

  if (payload.action === "set_agent_mode") {
    state.agentMode = payload.agentMode;
  } else if (payload.action === "update_profile_field") {
    state.businessProfile = state.businessProfile.map((field) =>
      field.key === payload.key
        ? { ...field, value: payload.value, status: payload.status }
        : field
    );
  } else if (payload.action === "transition_task") {
    state.tasks = state.tasks.map((task) =>
      task.id === payload.taskId
        ? { ...task, lifecycle: payload.lifecycle as TaskLifecycleState }
        : task
    );
  } else if (payload.action === "transition_article") {
    const target = state.articles.find((a) => a.id === payload.articleId);
    if (!target) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }
    if (
      (payload.state === "scheduled" || payload.state === "published") &&
      !target.qa.passed
    ) {
      return NextResponse.json(
        {
          error: `QA Gate blocked transition: score ${target.qa.weightedScore}/100 or hard failures present.`,
        },
        { status: 422 }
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
        : article
    );
  } else if (payload.action === "toggle_integration") {
    state.integrations = state.integrations.map((item) =>
      item.id === payload.integrationId
        ? {
            ...item,
            connected: !item.connected,
            lastSyncedAt: !item.connected ? new Date().toISOString() : item.lastSyncedAt,
          }
        : item
    );
  }

  await saveWorkspaceState(state);
  return NextResponse.json(state);
}
