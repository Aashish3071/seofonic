import { reserve } from "@/lib/store/limits";
import { refreshKeywords } from "@/lib/seo/keywords";
import { rescoreKeyword } from "@/lib/keywords/engine";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { collectDataset, gatewayWriter } from "@/lib/engine/collect";
import { analyse, assignAction, markAction } from "@/lib/engine/run";
import { access, saveWorkspaceState, verified } from "@/lib/store/workspace";

// Search Console, Google Ads and the AI drafts can each take several seconds.
export const maxDuration = 60;

const today = () => new Date().toISOString().slice(0, 10);
const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(req: NextRequest) {
  const row = await access(req);
  if (row instanceof Response) return row;
  return NextResponse.json({ analysis: row.state.analysis ?? null }, noStore);
}

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("run") }),
  z.object({
    action: z.literal("mark"),
    id: z.string().min(1).max(200),
    status: z.enum(["done", "dismissed", "open"]),
  }),
  z.object({
    action: z.literal("assign"),
    id: z.string().min(1).max(200),
    owner: z.string().trim().min(1).max(80).optional(),
    fixBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  const row = await access(req);
  if (row instanceof Response) return row;
  const input = body.safeParse(await req.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "That request isn’t one Seofonic understands." }, { status: 400 });
  const day = today();
  if (input.data.action === "assign") {
    if (!row.state.analysis) return NextResponse.json({ error: "Run the analysis first." }, { status: 409 });
    row.state.analysis = assignAction(row.state.analysis, input.data.id, input.data);
    const conflict = await saveWorkspaceState(row);
    if (conflict) return conflict;
    return NextResponse.json({ analysis: row.state.analysis }, noStore);
  }
  const limited = await reserve(row.id, "analysis");
  if (limited) return limited;
  const data = await collectDataset(row.state, { workspaceId: row.id, today: day, ownershipVerified: await verified(row) });
  if (input.data.action === "run") {
    if (data.keywords.length) row.state.keywords = refreshKeywords(row.state.keywords, data.keywords, new Date().toISOString()).map(k => rescoreKeyword(k, data.pages));
    row.state.analysis = await analyse(data, { today: day, writer: gatewayWriter(), previous: row.state.analysis ?? null });
  } else {
    if (!row.state.analysis) return NextResponse.json({ error: "Run the analysis first." }, { status: 409 });
    row.state.analysis = markAction(row.state.analysis, data, input.data.id, input.data.status, day);
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ analysis: row.state.analysis, keywords: row.state.keywords }, noStore);
}
