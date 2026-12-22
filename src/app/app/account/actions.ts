"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { account, cookieOptions } from "@/lib/account";
import { session, SITE_COOKIE } from "@/lib/store/workspace";
import { inviteEmail } from "@/lib/store/roles";

const back: (query: string) => never = (query) =>
  redirect("/app/account?" + query);
const id = z.string().uuid();
const role = z.enum(["editor", "viewer"]);
/** Most team members and pending invitations one website can have. */
const TEAM_LIMIT = 20;

async function signedIn() {
  const ctx = await session();
  if (!ctx) redirect("/app");
  return ctx;
}

export async function selectSite(form: FormData) {
  const ctx = await signedIn();
  const site = ctx.sites.find((s) => s.id === form.get("site"));
  if (site)
    (await cookies()).set(SITE_COOKIE, site.id, {
      ...cookieOptions,
      maxAge: 31536000,
    });
  redirect("/app");
}

export async function setPassword(form: FormData) {
  await signedIn();
  const password = String(form.get("password") ?? "");
  if (password.length < 10 || password.length > 256) back("error=password");
  const { error } = await (await account()).auth.updateUser({ password });
  if (error) back("error=password-save");
  back("done=password");
}

export async function signOutEverywhere() {
  await signedIn();
  await (await account()).auth.signOut({ scope: "global" });
  redirect("/app?sent=signedout");
}

export async function invite(form: FormData) {
  const ctx = await signedIn();
  const site = ctx.sites.find(
    (s) => s.id === form.get("site") && s.role === "owner",
  );
  const email = inviteEmail(form.get("email"));
  const r = role.safeParse(form.get("role"));
  if (!site || !email || !r.success) back("error=invite");
  if (email === ctx.user.email?.toLowerCase()) back("error=invite-self");
  const client = await account();
  const [members, invites] = await Promise.all([
    client
      .from("seofonic_members")
      .select("email", { count: "exact", head: true })
      .eq("workspace_id", site!.id),
    client
      .from("seofonic_invites")
      .select("email", { count: "exact", head: true })
      .eq("workspace_id", site!.id),
  ]);
  if ((members.count ?? 0) + (invites.count ?? 0) >= TEAM_LIMIT)
    back("error=team-full");
  const { error } = await client
    .from("seofonic_invites")
    .upsert(
      { workspace_id: site!.id, email, role: r.data },
      { onConflict: "workspace_id,email", ignoreDuplicates: true },
    );
  if (error) back("error=invite");
  back("done=invited");
}

export async function cancelInvite(form: FormData) {
  await signedIn();
  const invite = id.safeParse(form.get("invite"));
  if (invite.success)
    await (await account())
      .from("seofonic_invites")
      .delete()
      .eq("id", invite.data);
  back("done=updated");
}

export async function acceptInvite(form: FormData) {
  await signedIn();
  const invite = id.safeParse(form.get("invite"));
  if (!invite.success) back("error=accept");
  const { data, error } = await (
    await account()
  ).rpc("seofonic_accept_invite", { invite: invite.data });
  if (error || typeof data !== "string") back("error=accept");
  (await cookies()).set(SITE_COOKIE, data as string, {
    ...cookieOptions,
    maxAge: 31536000,
  });
  redirect("/app");
}

export async function declineInvite(form: FormData) {
  await signedIn();
  const invite = id.safeParse(form.get("invite"));
  if (invite.success)
    await (await account())
      .from("seofonic_invites")
      .delete()
      .eq("id", invite.data);
  back("done=updated");
}

export async function changeRole(form: FormData) {
  const ctx = await signedIn();
  const site = ctx.sites.find(
    (s) => s.id === form.get("site") && s.role === "owner",
  );
  const user = id.safeParse(form.get("user"));
  const r = role.safeParse(form.get("role"));
  if (!site || !user.success || !r.success) back("error=team");
  const { error } = await (await account())
    .from("seofonic_members")
    .update({ role: r.data })
    .eq("workspace_id", site!.id)
    .eq("user_id", user.data!);
  if (error) back("error=team");
  back("done=updated");
}

export async function removeMember(form: FormData) {
  const ctx = await signedIn();
  const site = ctx.sites.find(
    (s) => s.id === form.get("site") && s.role === "owner",
  );
  const user = id.safeParse(form.get("user"));
  if (!site || !user.success) back("error=team");
  const { error } = await (await account())
    .from("seofonic_members")
    .delete()
    .eq("workspace_id", site!.id)
    .eq("user_id", user.data!);
  if (error) back("error=team");
  back("done=updated");
}

export async function leaveSite(form: FormData) {
  const ctx = await signedIn();
  const site = ctx.sites.find(
    (s) => s.id === form.get("site") && s.role !== "owner",
  );
  if (!site) back("error=team");
  const { error } = await (await account())
    .from("seofonic_members")
    .delete()
    .eq("workspace_id", site!.id)
    .eq("user_id", ctx.user.id);
  if (error) back("error=team");
  back("done=left");
}

export async function deleteSite(form: FormData) {
  const ctx = await signedIn();
  const site = ctx.sites.find(
    (s) => s.id === form.get("site") && s.role === "owner",
  );
  if (!site) back("error=delete-site");
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== site!.hostname)
    back("error=confirm-site");
  const { data, error } = await (await account())
    .from("seofonic_workspaces")
    .delete()
    .eq("id", site!.id)
    .eq("owner_id", ctx.user.id)
    .select("id");
  if (error || !data?.length) back("error=delete-site");
  const jar = await cookies();
  if (jar.get(SITE_COOKIE)?.value === site!.id) jar.delete(SITE_COOKIE);
  back("done=site-deleted");
}

export async function deleteAccount(form: FormData) {
  const ctx = await signedIn();
  const typed = String(form.get("confirm") ?? "").trim().toLowerCase();
  if (!ctx.user.email || typed !== ctx.user.email.toLowerCase())
    back("error=confirm-account");
  const client = await account();
  const { error } = await client.rpc("seofonic_delete_account");
  if (error) back("error=delete-account");
  // The user no longer exists, so this only clears this browser's cookies.
  await client.auth.signOut({ scope: "local" }).catch(() => undefined);
  const jar = await cookies();
  for (const c of jar.getAll())
    if (c.name.startsWith("sb-") || c.name.startsWith("sf-"))
      jar.delete(c.name);
  redirect("/app?sent=deleted");
}

export async function saveEmails(form: FormData) {
  const ctx = await signedIn();
  const choice = (name: string) => form.get(name) === "on";
  const values = {
    weekly: choice("weekly"),
    monthly: choice("monthly"),
    alerts: choice("alerts"),
  };
  // Row policies keep each person to their own row; user_id fills itself in.
  const settings = (await account()).from("seofonic_email_settings");
  const changed = await settings
    .update(values)
    .eq("user_id", ctx.user.id)
    .select("user_id");
  const { error } =
    !changed.error && !changed.data?.length
      ? await settings.insert(values)
      : changed;
  if (error) back("error=emails");
  back("done=emails");
}
