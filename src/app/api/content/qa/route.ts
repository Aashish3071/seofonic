import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluateArticleQa } from "@/lib/content/qa";
import { getWorkspaceState, saveWorkspaceState } from "@/lib/store/workspace";

const QaRequestSchema = z.object({
  articleId: z.string(),
  bodyMarkdown: z.string().optional(),
  sources: z.array(z.string()).optional(),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = QaRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid QA evaluation request." }, { status: 400 });
  }

  const state = await getWorkspaceState();
  const article = state.articles.find((a) => a.id === parsed.data.articleId);
  if (!article) {
    return NextResponse.json({ error: "Article not found." }, { status: 404 });
  }

  const nextBody = parsed.data.bodyMarkdown ?? article.bodyMarkdown;
  const nextSources = parsed.data.sources ?? article.sources;

  const qa = evaluateArticleQa({
    title: article.title,
    seoTitle: article.seoTitle,
    metaDescription: article.metaDescription,
    primaryKeyword: article.primaryKeyword,
    bodyMarkdown: nextBody,
    sources: nextSources,
  });

  state.articles = state.articles.map((a) =>
    a.id === article.id
      ? {
          ...a,
          bodyMarkdown: nextBody,
          sources: nextSources,
          wordCount: nextBody.trim().split(/\s+/).length,
          qa,
          state: qa.passed ? "pending approval" : "QA",
          updatedAt: new Date().toISOString(),
        }
      : a
  );

  await saveWorkspaceState(state);
  return NextResponse.json({ qa, articles: state.articles });
}
