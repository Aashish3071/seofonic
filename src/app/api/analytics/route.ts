import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  analyticsCallbackPath, analyticsConfig, analyticsCookie, analyticsGrant, analyticsScope, isProperty,
  matchingProperties, readReport, revoke, rootDomain, saveAnalyticsGrant, setAnalyticsProperty, streamsOnDomain,
} from "@/lib/seo/analytics";
import { seal } from "@/lib/seo/console";
import { access, saveWorkspaceState, verified } from "@/lib/store/workspace";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("connect") }),
  z.object({ action: z.literal("disconnect") }),
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("select"), property: z.string().trim().max(40) }),
  z.object({ action: z.literal("refresh") }),
]);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Google Analytics for one website. Only the owner of a verified website
 * connects, chooses the property or disconnects. Editors can refresh the
 * report. Only properties with a web stream on this website's own domain
 * are accepted, and every report counts this domain's hosts alone.
 */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const input = body.safeParse(await request.json().catch(() => null));
  if (!input.success) return fail("That request isn’t one Seofonic understands.", 400);
  const action = input.data.action;
  const config = analyticsConfig();
  if (!config) return fail("Google Analytics isn’t switched on for Seofonic yet.", 409);
  if (action !== "refresh" && row.role !== "owner") return fail("Only the owner can manage Google access.", 403);
  if (!(await verified(row)))
    return fail("Verify that you own this website first, with the DNS record at the top of the workspace.", 409);

  if (action === "connect") {
    const nonce = randomUUID();
    const redirect = new URL(request.url).origin + analyticsCallbackPath;
    const params = new URLSearchParams({
      client_id: config.id, redirect_uri: redirect, scope: analyticsScope,
      response_type: "code", access_type: "offline", prompt: "consent", state: nonce,
    });
    const response = NextResponse.json({ url: "https://accounts.google.com/o/oauth2/v2/auth?" + params }, { headers: { "Cache-Control": "no-store" } });
    const flow = { nonce, redirect, owner: row.owner_id, id: row.id, expires: Date.now() + 600000 };
    response.cookies.set(analyticsCookie, seal(JSON.stringify(flow), config.key, "analytics-oauth-state"),
      { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
    return response;
  }

  let grant;
  try {
    grant = await analyticsGrant(row.id);
  } catch (e) {
    if (action !== "disconnect") return fail((e as Error).message, 409);
  }
  if (action === "disconnect") {
    if (grant?.refresh) await revoke(grant.refresh);
    try {
      await saveAnalyticsGrant(row.id, "");
    } catch (e) {
      return fail((e as Error).message, 500);
    }
    delete row.state.googleAnalytics;
    const conflict = await saveWorkspaceState(row);
    return conflict ?? NextResponse.json({ reload: true });
  }
  if (!grant) return fail("Connect Google Analytics first.", 409);

  if (action === "list") {
    try {
      const choices = await matchingProperties(grant.token, row.hostname);
      row.state.googleAnalytics = { ...row.state.googleAnalytics, choices };
    } catch (e) {
      return fail((e as Error).message, 502);
    }
  } else if (action === "select") {
    const property = input.data.action === "select" ? input.data.property : "";
    if (!isProperty(property)) return fail("Choose a property from the list.", 400);
    try {
      if (!(await streamsOnDomain(grant.token, property, rootDomain(row.hostname))).length)
        return fail(`Choose a property with a web stream on ${row.hostname}.`, 400);
      await setAnalyticsProperty(row.id, property);
    } catch (e) {
      return fail((e as Error).message, 409);
    }
    row.state.googleAnalytics = { ...row.state.googleAnalytics, report: undefined };
    await readReport(row, grant.token, property);
  } else {
    if (!isProperty(grant.property)) return fail("Choose a Google Analytics property for this website first.", 409);
    await readReport(row, grant.token, grant.property);
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ googleAnalytics: row.state.googleAnalytics }, { headers: { "Cache-Control": "no-store" } });
}
