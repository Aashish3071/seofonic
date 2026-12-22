/**
 * FR-020: who may open the admin panel at /app/admin.
 *
 * Only a signed-in person whose confirmed email address is listed in
 * SEOFONIC_ADMIN_EMAILS (comma-separated) gets in, and only when the server
 * also has SUPABASE_SECRET_KEY. Everyone else, signed in or not, gets the
 * ordinary "page not found", so the panel's existence isn't revealed.
 * The check runs on the server for every request; nothing in the browser
 * or in a prompt can change it.
 */
type Env = Record<string, string | undefined>;
type Person = { id: string; email?: string | null; email_confirmed_at?: string | null };

const EMAIL = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

/** The allowed addresses, lower-cased. Malformed entries are ignored. */
export function adminEmails(env: Env = process.env): Set<string> {
  return new Set(
    (env.SEOFONIC_ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter((e) => EMAIL.test(e)),
  );
}

/** True only for a confirmed address on the allow-list. */
export function isAdmin(user: Person | null | undefined, env: Env = process.env): boolean {
  if (!user?.id || !user.email || !user.email_confirmed_at) return false;
  return adminEmails(env).has(user.email.trim().toLowerCase());
}
