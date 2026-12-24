import { activeTrial } from "@/lib/trial";
import { ownsDomain } from "@/lib/ownership";
import { cookies } from "next/headers";
import { account, configured } from "@/lib/account";
import type { WorkspaceState } from "@/lib/types";
import { NextResponse } from "next/server";
import { canEdit, pickSite, type Role } from "./roles";
import type { Profile } from "@/lib/profile";
import { tidyState } from "./tidy";
export { canEdit, pickSite, type Role } from "./roles";

export type Row = {
  id: string;
  owner_id: string;
  hostname: string;
  challenge: string;
  revision: number;
  trial_end: string;
  created_at: string;
  state: WorkspaceState;
  role: Role;
};
/** Cookie that remembers which website the signed-in user last opened. */
export const SITE_COOKIE = "sf-site";

async function table() {
  return (await account()).from("seofonic_workspaces");
}
export async function verified(row: Pick<Row, "hostname" | "challenge">) {
  return ownsDomain(row.hostname, row.challenge);
}
/**
 * The signed-in user, every website they can open (their own and the ones
 * shared with them) with their role on each, and the selected website.
 * Row policies in the database decide what is returned; the role here only
 * shapes the page and the API gate.
 */
export async function session(wanted?: string | null) {
  if (!configured()) return null;
  const client = await account();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user?.email_confirmed_at) return null;
  const [sitesRes, membersRes, accountRes, profileRes] = await Promise.all([
    client.from("seofonic_workspaces").select("*").order("created_at"),
    client
      .from("seofonic_members")
      .select("workspace_id, role")
      .eq("user_id", user.id),
    client
      .from("seofonic_accounts")
      .select("trial_end, site_limit")
      .eq("owner_id", user.id)
      .maybeSingle(),
    client
      .from("seofonic_profiles")
      .select(
        "full_name, company_name, company_website, job_role, team_size, heard_from, updated_at",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (sitesRes.error || membersRes.error || accountRes.error)
    throw new Error("Workspace unavailable");
  const roles = new Map<string, Role>(
    (membersRes.data ?? []).map((m) => [m.workspace_id, m.role as Role]),
  );
  const sites: Row[] = [];
  for (const r of sitesRes.data ?? []) {
    const role: Role | undefined =
      r.owner_id === user.id ? "owner" : roles.get(r.id);
    // Older websites may still hold sample data; it is cleared as they're read.
    if (role) sites.push({ ...r, state: tidyState(r.state, r.hostname), role } as Row);
  }
  const remembered = (await cookies()).get(SITE_COOKIE)?.value;
  const owned = sites.filter((s) => s.role === "owner").length;
  const siteLimit = accountRes.data?.site_limit ?? 1;
  return {
    user,
    sites,
    row: pickSite(sites, wanted ?? remembered),
    account: accountRes.data as {
      trial_end: string;
      site_limit: number;
    } | null,
    siteLimit,
    canAddSite: owned < siteLimit,
    // The sign-up answers. Undefined when they can't be read (for example
    // before the profiles migration is applied), so nothing asks for them.
    profile: profileRes.error
      ? undefined
      : ((profileRes.data ?? null) as
          | (Profile & { updated_at: string })
          | null),
  };
}
export async function createWorkspace(hostname: string, state: WorkspaceState) {
  const { data, error } = await (await table())
    .insert({ hostname, state })
    .select("id")
    .single();
  return error ? null : (data.id as string);
}
/**
 * Gate for the workspace API. Changes need the x-workspace header naming a
 * website the user can open, a JSON body, and the owner or editor role.
 * Pass write: false for requests that change nothing.
 */
export async function access(
  request: Request,
  { write = request.method !== "GET" }: { write?: boolean } = {},
) {
  const header = request.headers.get("x-workspace");
  const ctx = await session(header);
  if (!ctx)
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const row = ctx.row;
  if (!row || (header !== null && header !== row.id) || !activeTrial(row.trial_end))
    return NextResponse.json(
      { error: "An active workspace is required." },
      { status: 403 },
    );
  if (
    request.method !== "GET" &&
    (header !== row.id ||
      !request.headers.get("content-type")?.startsWith("application/json"))
  )
    return NextResponse.json(
      { error: "Reload this workspace before making changes." },
      { status: 403 },
    );
  if (write && !canEdit(row.role))
    return NextResponse.json(
      {
        error:
          "You can view this website but not change it. Ask its owner for editor access.",
      },
      { status: 403 },
    );
  // Who made a change, for records such as article versions and approvals.
  const actor: string = ctx.profile?.full_name?.trim() || ctx.user.email || "A team member";
  return Object.assign(row, { actor });
}
export async function saveWorkspaceState(row: Row) {
  const { error } = await (
    await table()
  )
    .update({ state: row.state, revision: row.revision + 1 })
    .eq("id", row.id)
    .eq("revision", row.revision)
    .gt("trial_end", new Date().toISOString())
    .select("id")
    .single();
  if (error)
    return NextResponse.json(
      { error: "Could not save. Reload the workspace and retry." },
      { status: 409 },
    );
}
const SAVE_TRIES = 5;
/**
 * Saves the result of slow work, such as a website check or an analysis. If
 * the workspace was edited while the work ran, the change is applied again to
 * the newest copy, so neither the edit nor the result is lost. `change` can
 * return a message to stop when the newest copy no longer fits the result.
 * On success `row` holds what was saved.
 */
export async function saveOntoLatest(
  row: Row,
  change: (row: Row) => string | void,
) {
  for (let attempt = 1; ; attempt += 1) {
    const refused = change(row);
    if (refused) return NextResponse.json({ error: refused }, { status: 409 });
    const conflict = await saveWorkspaceState(row);
    if (!conflict) {
      row.revision += 1;
      return;
    }
    if (attempt === SAVE_TRIES) return conflict;
    const latest = (await session(row.id))?.row;
    // Nobody else saved, or this person can no longer save: retrying won't help.
    if (
      !latest ||
      latest.id !== row.id ||
      latest.revision === row.revision ||
      !canEdit(latest.role) ||
      !activeTrial(latest.trial_end)
    )
      return conflict;
    Object.assign(row, latest);
  }
}
/**
 * Save the signed-in user's sign-up answers: a new row the first time, a
 * change after that. Row policies keep each person to their own row.
 */
export async function storeProfile(
  userId: string,
  profile: Profile,
  exists: boolean,
) {
  const profiles = (await account()).from("seofonic_profiles");
  const { error } = exists
    ? await profiles.update(profile).eq("user_id", userId)
    : await profiles.insert(profile);
  return !error;
}
