import { NextResponse } from "next/server";
import { z } from "zod";
import { safeFetchHtml } from "@/lib/crawler/audit";
import { confirmLive, publicState, publishToSite, unpublishFromSite } from "@/lib/content/publish";
import { assertPublishable, findArticle, markPublished, markWithdrawn, WorkflowError } from "@/lib/content/workflow";
import { sameSite } from "@/lib/engine/text";
import { access, saveWorkspaceState } from "@/lib/store/workspace";

export const maxDuration = 60;

const id = z.string().min(1).max(100);
const Schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("publish"), articleId: id }),
  z.object({ action: z.literal("mark_live"), articleId: id, url: z.string().url().max(2000) }),
  // Taking a post down is a deletion on the user's site: the request has to
  // carry its own confirmation, given in a separate step on the page.
  z.object({ action: z.literal("unpublish"), articleId: id, confirm: z.literal(true).optional() }),
  z.object({ action: z.literal("mark_taken_down"), articleId: id }),
]);

/**
 * Publishing to any kind of site (PRD FR-012): by signed webhook, through a
 * connected site builder, or posted by hand and confirmed by opening the live page. Nothing is marked live
 * without the site's answer or the page itself.
 */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid publishing request." }, { status: 400 });
  const p = parsed.data;
  const now = new Date();
  let result: { ok: boolean; message: string };
  try {
    if (p.action === "publish") {
      result = await publishToSite(row.state, p.articleId, row.actor, now, { workspaceId: row.id });
    } else if (p.action === "mark_live") {
      const article = assertPublishable(row.state, p.articleId);
      const live = await confirmLive(row.state, p.url);
      if (!live.ok) return NextResponse.json({ error: live.message }, { status: 422 });
      markPublished(row.state, article.id, {
        method: "manual",
        url: live.url,
        externalId: null,
        deliveryId: `${article.id}:manual:${now.toISOString()}`,
        at: now.toISOString(),
        by: row.actor,
      });
      result = { ok: true, message: `Live at ${live.url}` };
    } else if (p.action === "unpublish") {
      result = await unpublishFromSite(row.state, p.articleId, now, { confirmed: p.confirm === true, workspaceId: row.id });
    } else {
      // Taken down by hand: confirmed only when the page no longer opens.
      const article = findArticle(row.state, p.articleId);
      const url = article.publication?.url;
      if (article.state !== "published") return NextResponse.json({ error: "This article isn’t live." }, { status: 422 });
      if (url && sameSite(url, row.state.websiteDomain)) {
        const still = await safeFetchHtml(url).then(
          (r) => r.statusCode === 200,
          () => false,
        );
        if (still)
          return NextResponse.json({ error: `The page still opens at ${url}. Take it down on your site first.` }, { status: 422 });
      }
      markWithdrawn(row.state, article.id, now.toISOString());
      result = { ok: true, message: "Marked as taken down." };
    }
  } catch (e) {
    if (e instanceof WorkflowError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
  // A failed attempt is saved too, so the page can say what went wrong.
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  const state = publicState(row.state);
  return NextResponse.json(
    { ok: result.ok, message: result.message, articles: state.articles, contentPlan: state.contentPlan ?? null },
    { status: result.ok ? 200 : 502 },
  );
}
