import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { z } from "zod";
import { monthlyUsage, reviewArticle, withVersion } from "@/lib/content/articles";
import { AI_KEYS_NOTE, briefFromData, gatewayContentWriter, writeBrief, writeDraft } from "@/lib/content/ai";
import { publicState } from "@/lib/content/publish";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import type { ArticleRecord } from "@/lib/types";

export const maxDuration = 60;

const Schema = z.object({
  action: z.enum(["write_brief", "write_draft"]),
  articleId: z.string().min(1).max(100),
});

/**
 * Briefs and drafts written by an AI model (PRD FR-008, FR-009). Off, with
 * the key to add, when no AI key is set. A draft counts against the month's
 * article allowance only when one is saved.
 */
export async function POST(request: Request) {
  const first = await access(request);
  if (first instanceof Response) return first;
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const writer = gatewayContentWriter();
  if (!writer) return NextResponse.json({ error: AI_KEYS_NOTE }, { status: 503 });
  const { action, articleId } = parsed.data;
  const article = first.state.articles.find((a) => a.id === articleId);
  if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  if (article.state === "archived" || article.state === "published")
    return NextResponse.json({ error: "Restore or take down the article before rewriting it." }, { status: 422 });
  const now = new Date();
  const usage = monthlyUsage(first.state, now);
  if (action === "write_draft" && usage.used >= usage.limit)
    return NextResponse.json(
      { error: `This month’s ${usage.limit} AI drafts are used. You can still write and edit articles yourself.` },
      { status: 429 },
    );

  const limited = await reserve(first.id, "content");
  if (limited) return limited;
  // The model can take a while; work from what's saved, then apply the
  // result to a fresh copy so changes made meanwhile aren't lost.
  let update: (a: ArticleRecord) => ArticleRecord;
  let counted = false;
  if (action === "write_brief") {
    const base = article.brief ?? briefFromData(first.state, article.primaryKeyword, article.intent, undefined, now);
    const written = await writeBrief(first.state, { ...base, createdAt: now.toISOString() }, article.primaryKeyword, writer);
    update = (a) => ({
      ...a,
      brief: written.brief,
      // Fill only what's empty, so a person's own title is never replaced.
      title: a.bodyMarkdown.trim() || !written.title ? a.title : written.title,
      seoTitle: a.seoTitle.trim() ? a.seoTitle : written.seoTitle,
      metaDescription: a.metaDescription.trim() ? a.metaDescription : written.metaDescription,
      updatedAt: now.toISOString(),
    });
  } else {
    const draft = await writeDraft(first.state, article, writer);
    if (!draft)
      return NextResponse.json(
        { error: "The AI model didn’t return a draft. Try again in a minute." },
        { status: 502 },
      );
    counted = true;
    update = (a) => ({
      ...withVersion(a, a.draftedBy ?? "Earlier version", "Before an AI draft", now.toISOString()),
      bodyMarkdown: draft.bodyMarkdown,
      draftedBy: `Drafted by ${draft.provider} for ${first.actor}`,
      brief: a.brief ? { ...a.brief, checks: [...new Set([...a.brief.checks, ...draft.checks])] } : a.brief,
      approval: undefined,
      updatedAt: now.toISOString(),
    });
  }

  const row = await access(request);
  if (row instanceof Response) return row;
  const current = row.state.articles.find((a) => a.id === articleId);
  if (!current) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  const next = reviewArticle(row.state, update(current));
  const state: ArticleRecord["state"] = !next.bodyMarkdown.trim() ? "researched" : next.qa.passed ? "pending approval" : "QA";
  row.state.articles = row.state.articles.map((a) => (a.id === articleId ? { ...next, state } : a));
  if (counted) {
    const u = monthlyUsage(row.state, now);
    row.state.articlesMonth = u.month;
    row.state.monthlyArticlesUsed = u.used + 1;
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  const out = publicState(row.state);
  return NextResponse.json({
    articles: out.articles,
    monthlyArticlesUsed: out.monthlyArticlesUsed,
    articlesMonth: out.articlesMonth,
  });
}
