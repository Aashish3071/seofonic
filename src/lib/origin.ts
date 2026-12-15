export function origin() {
  const origin =
    process.env.SITE_URL ||
    (process.env.VERCEL_ENV === "production"
      ? "https://www.seofonic.com"
      : process.env.VERCEL_URL
        ? "https://" + process.env.VERCEL_URL
        : "http://localhost:3000");
  return new URL(origin).origin;
}
/**
 * Where a request should go instead, or null to serve it here.
 * - In production every request belongs on the main address, so a copy of
 *   the site on a Vercel address sends people (and their sign-in) there.
 * - A sign-in code that lands on the home page (Supabase does this when the
 *   return address isn't on its allow list) goes on to the sign-in callback,
 *   which finishes the sign-in.
 */
export function redirectFor(
  url: URL,
  { production, main }: { production: boolean; main: string },
): string | null {
  const home = new URL(main);
  const target = new URL(url.href);
  if (production) {
    target.protocol = home.protocol;
    target.host = home.host;
  }
  if (target.pathname === "/" && target.searchParams.has("code"))
    target.pathname = "/auth/callback";
  return target.href === url.href ? null : target.href;
}
