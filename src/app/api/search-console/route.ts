import { randomUUID } from "node:crypto";
import { callbackPath, connection, consoleConfig, consoleScope, flowCookie, saveConnection, seal } from "@/lib/seo/console";
import { NextResponse } from "next/server";
import { z } from "zod";
import { allowedProperty } from "@/lib/engine/collect";
import { checkPropertyAccess } from "@/lib/engine/sources/searchConsole";
import { access, saveWorkspaceState, verified } from "@/lib/store/workspace";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), property: z.string().trim().max(300) }),
  z.object({ action: z.literal("check") }),
  z.object({ action: z.literal("connect") }),
  z.object({ action: z.literal("disconnect") }),
]);

/**
 * Search Console for one website: save which property to read, and check
 * that the shared service account can read it. Only a property on the
 * website's own domain is accepted.
 */
export async function POST(request: Request) {
  const row = await access(request);
  if (row instanceof Response) return row;
  const input = body.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "That request isn’t one Seofonic understands." }, { status: 400 });
  const domain = row.hostname;
  const config = consoleConfig();
  if (input.data.action === "disconnect" || input.data.action === "connect") {
    if (row.role !== "owner") return NextResponse.json({error:"Only the owner can manage Google access."},{status:403});
    if (!config) return NextResponse.json({error:"Search Console setup is incomplete."},{status:409});
    if (input.data.action === "disconnect") {
      await saveConnection(row.id,"");
      return NextResponse.json({reload:true});
    }
    const property = allowedProperty(domain,row.state.searchConsole?.property);
    if (!property || !(await verified(row))) return NextResponse.json({error:"Verify your website and select its property first."},{status:409});
    const nonce = randomUUID();
    const redirect = new URL(request.url).origin + callbackPath;
    const params = new URLSearchParams({client_id:config.id, redirect_uri:redirect, scope:consoleScope,
      response_type:"code", access_type:"offline", prompt:"consent", state:nonce});
    const response = NextResponse.json({url:"https://accounts.google.com/o/oauth2/v2/auth?" + params},{headers:{"Cache-Control":"no-store"}});
    const flow = {nonce, redirect, property, owner:row.owner_id, id:row.id, expires:Date.now()+600000};
    response.cookies.set(flowCookie,seal(JSON.stringify(flow),config.key,"oauth-state"),
      {httpOnly:true,secure:true,sameSite:"lax",path:"/",maxAge:600});
    return response;
  }

  if (input.data.action === "save") {
    const property = input.data.property ? allowedProperty(domain, input.data.property) : allowedProperty(domain, undefined);
    if (!property)
      return NextResponse.json(
        { error: `Use a property for ${row.hostname}: sc-domain:${row.hostname} or https://${row.hostname}/.` },
        { status: 400 },
      );
    row.state.searchConsole = { property };
  } else {
    const json = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (!config && !json?.trim())
      return NextResponse.json({ error: "Search Console isn’t switched on for Seofonic yet." }, { status: 409 });
    if (!(await verified(row)))
      return NextResponse.json(
        { error: "Verify that you own this website first, with the DNS record at the top of the workspace." },
        { status: 409 },
      );
    const property = allowedProperty(domain, row.state.searchConsole?.property);
    if (!property) return NextResponse.json({error:"Save a property for this website."},{status:400});
    let accessToken;
    try {
      accessToken = await connection(row.id,property);
    } catch {
      return NextResponse.json({error:"Reconnect Google for this property."},{status:409});
    }
    const result = await checkPropertyAccess({
      accessToken: accessToken ?? undefined, serviceAccountJson: json,
      property,
      today: new Date().toISOString().slice(0, 10),
    });
    row.state.searchConsole = { property, checkedAt: new Date().toISOString(), ...result };
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ searchConsole: row.state.searchConsole }, { headers: { "Cache-Control": "no-store" } });
}
