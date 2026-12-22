/**
 * The server-side gate for /app/admin. Anyone who isn't an admin gets the
 * ordinary "page not found". See access.ts for who counts as an admin.
 */
import { notFound } from "next/navigation";
import { account, configured } from "@/lib/account";
import { adminClient } from "@/lib/store/admin";
import { isAdmin } from "./access";

export async function requireAdmin() {
  if (!configured()) notFound();
  const {
    data: { user },
  } = await (await account()).auth.getUser();
  if (!user || !isAdmin(user)) notFound();
  // The panel reads every account, which only the server's secret key can do.
  return { user, db: adminClient() };
}
