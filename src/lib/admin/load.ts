/**
 * FR-020: reads what the admin panel shows, with the server's secret key.
 * Call only after requireAdmin() has let the person in.
 *
 * Every visit is written to seofonic_admin_log first. If that write fails
 * (for example before the admin migration is run), nothing else is read,
 * so no visit goes unrecorded.
 *
 * Websites are read without their content: only the hostname, owner, dates,
 * the background crawl's status and the date of the last whole-site check.
 */
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { daysBack, type SiteRow, type UsageRow } from "./overview";

export type Profile = {
  user_id: string;
  full_name: string;
  company_name: string;
  job_role: string;
  team_size: string;
  heard_from: string;
};
export type AccountRow = { owner_id: string; trial_end: string; site_limit: number; created_at: string };
export type LogRow = { at: string; admin_email: string; action: string; detail: string };

const MAX = 1000;

async function allUsers(db: SupabaseClient) {
  const users: User[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: MAX });
    if (error) throw new Error("users");
    users.push(...data.users);
    if (data.users.length < MAX) break;
  }
  return users;
}

export async function recordVisit(db: SupabaseClient, admin: User, action: string, detail = "") {
  const { error } = await db.from("seofonic_admin_log").insert({
    admin_id: admin.id,
    admin_email: (admin.email ?? "").toLowerCase(),
    action: action.slice(0, 60),
    detail: detail.slice(0, 500),
  });
  return !error;
}

export async function loadOverview(db: SupabaseClient, now = Date.now()) {
  const since = daysBack(6, now);
  const [users, profiles, accounts, sites, members, invites, connections, usage, log] =
    await Promise.all([
      allUsers(db),
      db.from("seofonic_profiles")
        .select("user_id, full_name, company_name, job_role, team_size, heard_from")
        .limit(MAX * 20),
      db.from("seofonic_accounts").select("owner_id, trial_end, site_limit, created_at").limit(MAX * 20),
      db.from("seofonic_workspaces")
        .select("id, owner_id, hostname, created_at, trial_end, crawl:state->crawl, checked_at:state->siteCheck->>checkedAt")
        .order("created_at", { ascending: false })
        .limit(MAX * 20),
      db.from("seofonic_members").select("workspace_id, user_id, role").limit(MAX * 20),
      db.from("seofonic_invites").select("workspace_id, expires_at").limit(MAX * 20),
      db.from("seofonic_search_connections").select("workspace_id").limit(MAX * 20),
      db.from("seofonic_operation_usage").select("scope, operation, day, used").gte("day", since).limit(MAX * 20),
      db.from("seofonic_admin_log")
        .select("at, admin_email, action, detail")
        .order("at", { ascending: false })
        .limit(20),
    ]);
  // Tables that are core to Seofonic must read; without them the figures would be wrong.
  for (const r of [accounts, sites, members, invites, usage, log])
    if (r.error) throw new Error("read");
  return {
    users,
    // The profiles and Search Console tables come from later migrations;
    // when one isn't there yet, the panel says so instead of failing.
    profiles: profiles.error ? null : (profiles.data as Profile[]),
    accounts: accounts.data as AccountRow[],
    sites: sites.data as unknown as SiteRow[],
    members: members.data as { workspace_id: string; user_id: string; role: string }[],
    invites: invites.data as { workspace_id: string; expires_at: string }[],
    connections: connections.error ? null : new Set((connections.data ?? []).map((c) => c.workspace_id as string)),
    usage: usage.data as UsageRow[],
    log: log.data as LogRow[],
  };
}
