import { NextRequest, NextResponse } from "next/server";
import { open, exchange } from "@/lib/seo/console";
import {
  analyticsCallbackPath, analyticsConfig, analyticsCookie, analyticsScope, matchingProperties, readReport, saveAnalyticsGrant,
} from "@/lib/seo/analytics";
import { access, saveWorkspaceState, verified } from "@/lib/store/workspace";

/**
 * Google sends the owner back here after they agree to read-only Analytics
 * access. The grant is kept only for the website that asked, and only when
 * its owner is still signed in and the domain is still verified.
 */
export async function GET(request: NextRequest) {
  const finish = (status: string) => {
    const response = NextResponse.redirect(new URL("/app?view=integrations&ga=" + status, request.url));
    response.cookies.set(analyticsCookie, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  };
  const config = analyticsConfig();
  const cookie = request.cookies.get(analyticsCookie)?.value;
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!config || !cookie || !code || params.has("error")) return finish("cancelled");
  try {
    const flow = JSON.parse(open(cookie, config.key, "analytics-oauth-state"));
    if (flow.expires < Date.now() || flow.nonce !== params.get("state") ||
        flow.redirect !== request.nextUrl.origin + analyticsCallbackPath) return finish("expired");
    const row = await access(request, { write: true });
    if (row instanceof Response || row.id !== flow.id || row.owner_id !== flow.owner ||
        row.role !== "owner" || !(await verified(row))) return finish("verify");
    const tokens = await exchange(config, { grant_type: "authorization_code", code, redirect_uri: flow.redirect },
      analyticsScope, "Analytics");
    if (!tokens.refresh_token) return finish("reconnect");
    const choices = await matchingProperties(tokens.access_token, row.hostname);
    const property = choices.length === 1 ? choices[0].property : "";
    await saveAnalyticsGrant(row.id, property, tokens.refresh_token);
    row.state.googleAnalytics = { choices };
    if (property) await readReport(row, tokens.access_token, property);
    if (await saveWorkspaceState(row)) return finish("failed");
    return finish(property ? "connected" : choices.length ? "choose" : "none");
  } catch {
    return finish("failed");
  }
}
