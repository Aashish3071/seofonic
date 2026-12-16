import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { publicState } from "@/lib/content/publish";
import { applyContentAction, WorkflowError, type ContentAction } from "@/lib/content/workflow";
import { access, saveWorkspaceState } from "@/lib/store/workspace";

const id = z.string().min(1).max(100);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const topic = z.string().trim().min(2).max(200);

const Schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("build_plan") }),
  z.object({ action: z.literal("add_plan_item"), topic, publishDate: date }),
  z.object({
    action: z.literal("update_plan_item"),
    itemId: id,
    topic: topic.optional(),
    publishDate: date.optional(),
    status: z.enum(["planned", "skipped"]).optional(),
  }),
  z.object({ action: z.literal("remove_plan_item"), itemId: id }),
  z.object({ action: z.literal("start_article"), itemId: id.optional(), topic: topic.optional() }),
  z.object({
    action: z.literal("save_article"),
    articleId: id,
    title: z.string().max(200),
    seoTitle: z.string().max(200),
    metaDescription: z.string().max(400),
    slug: z.string().max(120),
    bodyMarkdown: z.string().max(60_000),
    sources: z.array(z.string().max(500)).max(30),
  }),
  z.object({ action: z.literal("restore_version"), articleId: id, index: z.number().int().min(0).max(50) }),
  z.object({ action: z.literal("confirm_claims"), articleId: id }),
  z.object({ action: z.literal("approve"), articleId: id }),
  z.object({ action: z.literal("withdraw_approval"), articleId: id }),
  z.object({ action: z.literal("set_date"), articleId: id, date: date.nullable() }),
  z.object({ action: z.literal("archive"), articleId: id }),
  z.object({ action: z.literal("restore"), articleId: id }),
]);

/** The 30-day plan and the editorial workflow (PRD FR-007 and FR-011). */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid content request." }, { status: 400 });
  try {
    applyContentAction(row.state, parsed.data as ContentAction, {
      now: new Date(),
      actor: row.actor,
      newId: () => randomUUID(),
    });
  } catch (e) {
    if (e instanceof WorkflowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  const state = publicState(row.state);
  return NextResponse.json({ contentPlan: state.contentPlan ?? null, articles: state.articles });
}
