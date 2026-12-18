import { reserve } from "@/lib/store/limits";
import { hostName } from "@/lib/answers";
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { access, saveWorkspaceState } from "@/lib/store/workspace";
import { projectSchema, readEvidence, type Evidence } from "@/lib/visibility";
export const maxDuration = 60;
export async function POST(req: NextRequest) {
  const error = (message: string, status: number) =>
    NextResponse.json({ error: message }, { status });
  const row = await access(req);
  if (row instanceof Response) return row;
  const secret = process.env.SEO_SCAN_TOKEN;
  const key = process.env.OPENAI_API_KEY;
  if (!key || !secret || secret.length < 24)
    return error(
      "Live monitoring is not configured. No scan was recorded.",
      503,
    );
  const supplied = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + secret);
  if (
    expected.length !== supplied.length ||
    !timingSafeEqual(expected, supplied)
  )
    return error("A valid operator code is required.", 403);
  const input = projectSchema.safeParse(await req.json().catch(() => null));
  if (!input.success)
    return error(
      "Check your domain and use one to five distinct, unbranded questions.",
      400,
    );
  const project = input.data;
  if (hostName(project.domain) !== row.hostname)
    return error("Select the workspace for this website before monitoring it.", 400);
  const limited = await reserve(row.id, "visibility");
  if (limited) return limited;
  const rows: Evidence[] = [];
  const failed: string[] = [];
  // Never send the target, competitors, audit or previous answers to the provider.
  const results = await Promise.allSettled(
    project.prompts.map(async (prompt) => {
      const res = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.SEO_SCAN_MODEL || "gpt-5-mini",
          store: false,
          tools: [{ type: "web_search" }],
          tool_choice: "required",
          max_tool_calls: 2,
          max_output_tokens: 2200,
          input: prompt,
          instructions:
            "Use web search. Answer concisely in English using current evidence. Cite supporting sources inline. Do not invent options.",
        }),
        signal: AbortSignal.timeout(48000),
        cache: "no-store",
      });
      if (!res.ok) throw Error("Search provider unavailable");
      return readEvidence(await res.json(), project, prompt);
    }),
  );
  results.forEach((r, i) =>
    r.status === "fulfilled"
      ? rows.push(r.value)
      : failed.push(project.prompts[i]),
  );
  if (!rows.length)
    return error(
      "No complete web-backed answers. Check provider access and retry. No score was recorded.",
      502,
    );
  const scan = { date: new Date().toISOString(), project, rows, failed };
  row.state.scans = [scan, ...(row.state.scans ?? [])].slice(0, 10);
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json(scan, { headers: { "Cache-Control": "no-store" } });
}
