import { NextResponse } from "next/server";
import { z } from "zod";
import { allowedProperty } from "@/lib/engine/collect";
import { checkPropertyAccess } from "@/lib/engine/sources/searchConsole";
import { access, saveWorkspaceState, verified } from "@/lib/store/workspace";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), property: z.string().trim().max(300) }),
  z.object({ action: z.literal("check") }),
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
  const domain = row.state.websiteDomain || row.hostname;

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
    if (!json?.trim())
      return NextResponse.json({ error: "Search Console isn’t switched on for Seofonic yet." }, { status: 409 });
    if (!(await verified(row)))
      return NextResponse.json(
        { error: "Verify that you own this website first, with the DNS record at the top of the workspace." },
        { status: 409 },
      );
    const property = allowedProperty(domain, row.state.searchConsole?.property)!;
    const result = await checkPropertyAccess({
      serviceAccountJson: json,
      property,
      today: new Date().toISOString().slice(0, 10),
    });
    row.state.searchConsole = { property, checkedAt: new Date().toISOString(), ...result };
  }
  const conflict = await saveWorkspaceState(row);
  if (conflict) return conflict;
  return NextResponse.json({ searchConsole: row.state.searchConsole }, { headers: { "Cache-Control": "no-store" } });
}
