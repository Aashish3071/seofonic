import { account } from "@/lib/account";
import { origin } from "@/lib/origin";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  const ok =
    code && !(await (await account()).auth.exchangeCodeForSession(code)).error;
  return NextResponse.redirect(
    origin() + (ok ? "/app" : "/app?error=callback"),
  );
}
