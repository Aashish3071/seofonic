import { NextResponse } from "next/server";
import { z } from "zod";
import { reviewArticle } from "@/lib/content/articles";
import { publicState } from "@/lib/content/publish";
import { access, saveWorkspaceState } from "@/lib/store/workspace";

const QaRequestSchema = z.object({ articleId: z.string().min(1).max(100) });

/** Scores a saved article again. Edits go through /api/content, which keeps versions. */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = QaRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid QA evaluation request." }, { status: 400 });
  const article = row.state.articles.find((a) => a.id === parsed.data.articleId);
  if (!article) return NextResponse.json({ error: "Article not found." }, { status: 404 });
  const next = reviewArticle(row.state, article);
  row.state.articles = row.state.articles.map((a) => (a.id === article.id ? next : a));
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ qa: next.qa, articles: publicState(row.state).articles });
}
