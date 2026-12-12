import { activeTrial } from "@/lib/trial";
import { resolveTxt } from "node:dns/promises";
import { account, configured } from "@/lib/account";
import type { WorkspaceState } from "@/lib/types";
import { NextResponse } from "next/server";

type Row = {
  id: string;
  owner_id: string;
  hostname: string;

  challenge: string;
  revision: number;
  trial_end: string;
  state: WorkspaceState;
};
async function table() {
  return (await account()).from("seofonic_workspaces");
}
export async function verified(row: Row) {
  const records = await resolveTxt("_seofonic." + row.hostname).catch(() => []);
  return records.some(
    (parts) => parts.join("") === "seofonic=" + row.challenge,
  );
}
export async function session() {
  if (!configured()) return null;
  const {
    data: { user },
  } = await (await account()).auth.getUser();
  if (!user?.email_confirmed_at) return null;
  const { data, error } = await (
    await table()
  )
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (error) throw new Error("Workspace unavailable");
  return { user, row: data as Row | null };
}
export async function createWorkspace(hostname: string, state: WorkspaceState) {
  const { error } = await (await table()).insert({ hostname, state });
  return !error;
}
export async function access(request: Request) {
  const ctx = await session();
  if (!ctx)
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const row = ctx.row;
  if (!row || !activeTrial(row.trial_end))
    return NextResponse.json(
      { error: "An active workspace is required." },
      { status: 403 },
    );
  if (
    request.method !== "GET" &&
    (request.headers.get("x-workspace") !== row.id ||
      !request.headers.get("content-type")?.startsWith("application/json"))
  )
    return NextResponse.json(
      { error: "Reload this workspace before making changes." },
      { status: 403 },
    );
  return row;
}
export async function saveWorkspaceState(row: Row) {
  const { error } = await (
    await table()
  )
    .update({ state: row.state, revision: row.revision + 1 })
    .eq("owner_id", row.owner_id)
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
