import { NextRequest, NextResponse } from "next/server";
import { allowedProperty } from "@/lib/engine/collect";
import { checkPropertyAccess } from "@/lib/engine/sources/searchConsole";
import { callbackPath, consoleConfig, exchange, flowCookie, open, saveConnection } from "@/lib/seo/console";
import { access, verified } from "@/lib/store/workspace";

export async function GET(request: NextRequest) {
  const finish = (status: string) => {
    const response = NextResponse.redirect(new URL("/app?view=integrations&gsc=" + status,request.url));
    response.cookies.set(flowCookie,"",{httpOnly:true, secure:true, sameSite:"lax", path:"/",maxAge:0});
    response.headers.set("Cache-Control","no-store");
    response.headers.set("Referrer-Policy","no-referrer");
    return response;
  };
  const config = consoleConfig();
  const cookie = request.cookies.get(flowCookie)?.value;
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  if (!config || !cookie || !code || params.has("error")) return finish("cancelled");
  try {
    const flow = JSON.parse(open(cookie,config.key,"oauth-state"));
    if (flow.expires < Date.now() || flow.nonce !== params.get("state") ||
        flow.redirect !== request.nextUrl.origin + callbackPath) return finish("expired");
    const row = await access(request,{write:true});
    if (row instanceof Response || row.id !== flow.id || row.owner_id !== flow.owner ||
        row.role !== "owner" || !(await verified(row))) return finish("verify");
    const property = allowedProperty(row.hostname,row.state.searchConsole?.property);
    if (!property || property !== flow.property) return finish("property");
    const tokens = await exchange(config,{grant_type:"authorization_code",code,redirect_uri:flow.redirect});
    if (!tokens.refresh_token) return finish("reconnect");
    const result = await checkPropertyAccess({accessToken:tokens.access_token,property,today:new Date().toISOString().slice(0,10)});
    if (!result.ok) return finish("property");
    await saveConnection(row.id,property,tokens.refresh_token);
    return finish("connected");
  } catch {
    return finish("failed");
  }
}
