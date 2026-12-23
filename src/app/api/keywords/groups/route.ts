import { NextResponse } from "next/server";
import { z } from "zod";
import { pagesFor } from "@/lib/engine/collect";
import { groupsFor } from "@/lib/keywords/groups";
import { rescoreKeyword } from "@/lib/keywords/engine";
import { onWorkspaceSite } from "@/lib/site";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import type { AuditReport, WorkspaceState } from "@/lib/types";

const noStore = { headers: { "Cache-Control": "no-store" } };

/** The pages a group can be matched to: checked pages on this website that may be indexed. */
function matchable(state: WorkspaceState, hostname: string): AuditReport[] {
  return pagesFor(state).filter((p) => onWorkspaceSite(hostname, p.url) && !p.signals?.noindex);
}

function body(state: WorkspaceState, hostname: string) {
  const pages = matchable(state, hostname);
  return {
    groups: groupsFor(state, pages),
    pages: pages.map((p) => ({ url: p.url, title: p.pageSummary.title })),
    keywords: state.keywords,
  };
}

export async function GET(request: Request) {
  const row = await access(request, { write: false });
  if (row instanceof Response) return row;
  return NextResponse.json(body(row.state, row.hostname), noStore);
}

const PickSchema = z.object({
  /** The keywords of one group. */
  ids: z.array(z.string().min(1).max(80)).min(1).max(200),
  /** A checked page of this website, null for "no page covers this yet", or "auto" to undo a choice. */
  mappedUrl: z.union([z.string().url().max(2048), z.null(), z.literal("auto")]),
});

/** Saves the user's page choice for a group of keywords. */
export async function PATCH(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = PickSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Pick a page for this topic." }, { status: 400 });
  const { ids, mappedUrl } = parsed.data;
  const state = row.state;
  const pages = matchable(state, row.hostname);
  if (typeof mappedUrl === "string" && mappedUrl !== "auto" && !pages.some((p) => p.url === mappedUrl))
    return NextResponse.json(
      { error: "Pick one of the pages from the latest website check." },
      { status: 400 },
    );
  const wanted = new Set(ids);
  if (state.keywords.filter((k) => wanted.has(k.id)).length !== wanted.size)
    return NextResponse.json({ error: "Your keywords have changed. Reload the workspace." }, { status: 409 });
  const all = pagesFor(state);
  const at = new Date().toISOString();
  state.keywords = state.keywords.map((k) => {
    if (!wanted.has(k.id)) return k;
    if (mappedUrl === "auto") {
      const { pageChoice: _undo, ...rest } = k;
      void _undo;
      return rescoreKeyword(rest, all);
    }
    return rescoreKeyword({ ...k, pageChoice: { url: mappedUrl, at } }, all);
  });
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json(body(state, row.hostname), noStore);
}
