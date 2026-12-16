import { NextResponse } from "next/server";
import { z } from "zod";
import { checkWebhookUrl, newSecret, publicState, sendWebhook, webhookPayload } from "@/lib/content/publish";
import { access, saveWorkspaceState } from "@/lib/store/workspace";

const noStore = { headers: { "Cache-Control": "no-store" } };

/** The signing key, for owners and editors setting up their site. Never part of the workspace state sent to pages. */
export async function GET(request: Request) {
  const row = await access(request, { write: true });
  if (row instanceof Response) return row;
  return NextResponse.json({ secret: row.state.publishing?.secret ?? null }, noStore);
}

const Schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set"), kind: z.enum(["webhook", "manual"]), webhookUrl: z.string().max(2000).optional() }),
  z.object({ action: z.literal("rotate_secret") }),
  z.object({ action: z.literal("test") }),
]);

/** Where approved articles go: a webhook on the user's side, or posted by hand. */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const parsed = Schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const p = parsed.data;
  const current = row.state.publishing;
  const now = new Date().toISOString();
  if (p.action === "set") {
    if (p.kind === "webhook") {
      if (!p.webhookUrl?.trim()) return NextResponse.json({ error: "Add the webhook address." }, { status: 400 });
      try {
        await checkWebhookUrl(p.webhookUrl);
      } catch (e) {
        return NextResponse.json({ error: e instanceof Error ? e.message : "That address isn’t allowed." }, { status: 422 });
      }
      const changed = current?.webhookUrl !== p.webhookUrl.trim();
      row.state.publishing = {
        kind: "webhook",
        webhookUrl: p.webhookUrl.trim(),
        secret: current?.secret ?? newSecret(),
        test: changed ? undefined : current?.test,
      };
    } else {
      row.state.publishing = { ...current, kind: "manual" };
      // Without a webhook, approved articles wait for a person, so nothing stays scheduled.
      row.state.articles = row.state.articles.map((a) =>
        a.state === "scheduled" || a.state === "failed" ? { ...a, state: "pending approval", updatedAt: now } : a,
      );
    }
  } else if (p.action === "rotate_secret") {
    if (current?.kind !== "webhook") return NextResponse.json({ error: "Set a webhook first." }, { status: 422 });
    row.state.publishing = { ...current, secret: newSecret(), test: undefined };
  } else {
    if (current?.kind !== "webhook" || !current.webhookUrl)
      return NextResponse.json({ error: "Set a webhook first." }, { status: 422 });
    const result = await sendWebhook(current, webhookPayload(row.state, null, "test", `test:${now}`, now));
    row.state.publishing = {
      ...current,
      test: { at: now, ok: result.ok, message: result.message },
    };
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  const state = publicState(row.state);
  return NextResponse.json({ publishing: state.publishing ?? null, articles: state.articles }, noStore);
}
