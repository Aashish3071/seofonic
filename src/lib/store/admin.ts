/**
 * A Supabase client with the project's secret key, for the scheduled weekly
 * re-run only, which has no signed-in user. Never used for a request that a
 * user makes. Null until SUPABASE_SECRET_KEY is set on the server.
 */
import { createClient } from "@supabase/supabase-js";
import { url } from "@/lib/supabase-config";

export function adminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!secret) return null;
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
