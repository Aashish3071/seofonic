import { url, key } from "@/lib/supabase-config";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { origin, redirectFor } from "@/lib/origin";
export async function proxy(request: NextRequest) {
  const moved = redirectFor(new URL(request.url), {
    production: process.env.VERCEL_ENV === "production",
    main: origin(),
  });
  if (moved) return NextResponse.redirect(moved, 308);
  // The home page passes through untouched, so it stays cacheable.
  if (request.nextUrl.pathname === "/") return NextResponse.next();
  let res = NextResponse.next({ request });
  if (
    url &&
    key &&
    request.cookies.getAll().some((c) => c.name.includes("auth-token"))
  ) {
    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          for (const c of values) request.cookies.set(c.name, c.value);
          res = NextResponse.next({ request });
          for (const c of values)
            res.cookies.set(c.name, c.value, {
              ...c.options,
              httpOnly: true,
              secure: process.env.VERCEL === "1",
              sameSite: "lax",
              path: "/",
            });
        },
      },
    });
    await client.auth.getUser();
  }
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const config = {
  matcher: ["/", "/app/:path*", "/auth/:path*", "/api/:path*"],
};
