import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { collectDataset, gatewayWriter } from "@/lib/engine/collect";
import { analyse, markAction } from "@/lib/engine/run";
import { access, saveWorkspaceState } from "@/lib/store/workspace";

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
]);

export async function POST(req: NextRequest) {
  const row = await access(req);
  if (row instanceof Response) return row;
  const input = body.safeParse(await req.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "That request isn’t one Seofonic understands." }, { status: 400 });
  const day = today();
  const data = await collectDataset(row.state, { today: day });
  if (input.data.action === "run") {
    row.state.analysis = await analyse(data, { today: day, writer: gatewayWriter(), previous: row.state.analysis ?? null });
  } else {
    if (!row.state.analysis) return NextResponse.json({ error: "Run the analysis first." }, { status: 409 });
    row.state.analysis = markAction(row.state.analysis, data, input.data.id, input.data.status, day);
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ analysis: row.state.analysis }, noStore);
}
