import { account } from "@/lib/account";
import { origin } from "@/lib/origin";
import { safeNext } from "@/lib/store/roles";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const ok =
    code && !(await (await account()).auth.exchangeCodeForSession(code)).error;
  // A password reset sets sf-next so the link lands on the account page,
  // where a new password can be chosen. Only known paths are allowed.
  const jar = await cookies();
  const next = safeNext(jar.get("sf-next")?.value);
  jar.delete("sf-next");
  return NextResponse.redirect(
    origin() + (ok ? next : "/app?error=callback"),
  );
}
