import { NextResponse } from "next/server";
import { z } from "zod";
import { isSiteBuilder, SITE_BUILDERS } from "@/lib/content/destination";
import { checkWebhookUrl, newSecret, publicState, sendWebhook, testDestination, webhookPayload } from "@/lib/content/publish";
import { CONNECTORS, SiteError } from "@/lib/content/sites";
import { KEY_MISSING, publishingKey, sealCredential } from "@/lib/content/sites/vault";
import { access, saveWorkspaceState } from "@/lib/store/workspace";

// Connecting a site builder makes a few calls to it, each with its own time limit.
export const maxDuration = 60;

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
  z.object({
    action: z.literal("connect"),
    kind: z.enum(SITE_BUILDERS as [string, ...string[]]),
    fields: z.record(z.string().max(4000)),
  }),
  z.object({ action: z.literal("test") }),
]);

/**
 * Where approved articles go: a webhook on the user's side, a connected site
 * builder, or posted by hand. A builder's sign-in details are checked with
 * the builder, then kept encrypted and never sent back to a page.
 */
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
      // Switching away from a site builder forgets its sign-in details.
      row.state.publishing = {
        kind: "webhook",
        webhookUrl: p.webhookUrl.trim(),
        secret: current?.secret ?? newSecret(),
        test: changed || current?.kind !== "webhook" ? undefined : current?.test,
      };
    } else {
      row.state.publishing = {
        kind: "manual",
        ...(current?.webhookUrl ? { webhookUrl: current.webhookUrl, secret: current.secret } : {}),
      };
      // Without a webhook, approved articles wait for a person, so nothing stays scheduled.
      row.state.articles = row.state.articles.map((a) =>
        a.state === "scheduled" || a.state === "failed" ? { ...a, state: "pending approval", updatedAt: now } : a,
      );
    }
  } else if (p.action === "connect") {
    const kind = p.kind;
    if (!isSiteBuilder(kind)) return NextResponse.json({ error: "Seofonic can’t connect that kind of site." }, { status: 400 });
    if (!publishingKey()) return NextResponse.json({ error: KEY_MISSING }, { status: 503 });
    try {
      const { settings, secret } = await CONNECTORS[kind].connect(p.fields, { websiteDomain: row.state.websiteDomain, fetcher: fetch });
      row.state.publishing = {
        kind,
        builder: { ...settings, connectedAt: now, connectedBy: row.actor },
        credential: sealCredential(secret, row.id, kind),
        test: { at: now, ok: true, message: `Connected: ${settings.label}.` },
      };
    } catch (e) {
      if (e instanceof SiteError) return NextResponse.json({ error: e.message }, { status: e.status === 503 ? 503 : 422 });
      throw e;
    }
  } else if (p.action === "rotate_secret") {
    if (current?.kind !== "webhook") return NextResponse.json({ error: "Set a webhook first." }, { status: 422 });
    row.state.publishing = { ...current, secret: newSecret(), test: undefined };
  } else if (current && isSiteBuilder(current.kind)) {
    const result = await testDestination(row.state, row.id);
    row.state.publishing = { ...current, test: { at: now, ...result } };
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
