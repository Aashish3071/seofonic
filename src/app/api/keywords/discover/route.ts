import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { z } from "zod";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import { discover, phraseKey } from "@/lib/keywords/discover";

export const maxDuration = 60;
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("discover"), country: z.enum(["", "IN", "US", "GB", "AU", "CA"]) }),
  z.object({ action: z.literal("save"), ids: z.array(z.string().uuid()).min(1).max(30) }),
]);

export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the selected market or phrases." }, { status: 400 });
  const input = parsed.data;
  const state = row.state;
  if (input.action === "discover") {
    const previous = state.discovery;
    if (previous && Date.now() - Date.parse(previous.createdAt) < 30_000)
      return NextResponse.json({ error: "Please wait 30 seconds before refreshing the suggestions." }, { status: 429 });
    const limited = await reserve(row.id, "keywords");
    if (limited) return limited;
    state.discovery = await discover(state, row.hostname, input.country);
  } else {
    const ids = new Set(input.ids);
    const selected = state.discovery?.items.filter(k => ids.has(k.id)) ?? [];
    if (!state.discovery || selected.length !== ids.size)
      return NextResponse.json({ error: "Suggestions have changed. Reload the workspace." }, { status: 409 });
    const saved = new Set(state.keywords.map(k => phraseKey(k.keyword)));
    state.keywords = [...selected.filter(k => !saved.has(phraseKey(k.keyword))), ...state.keywords];
    state.discovery.items = state.discovery.items.filter(k => !ids.has(k.id));
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ discovery: state.discovery, keywords: state.keywords }, { headers: { "Cache-Control": "no-store" } });
}
