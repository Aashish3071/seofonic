import { NextResponse } from "next/server";
import { account } from "@/lib/account";
import { session } from "@/lib/store/workspace";

/**
 * Everything Seofonic holds for the signed-in account, as one JSON file.
 * Row policies limit each query to what this user may read.
 */
export async function GET() {
  const ctx = await session();
  if (!ctx)
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const client = await account();
  const [members, invites] = await Promise.all([
    client.from("seofonic_members").select("*").order("created_at"),
    client.from("seofonic_invites").select("*").order("created_at"),
  ]);
  if (members.error || invites.error)
    return NextResponse.json(
      { error: "Your data couldn’t be gathered. Try again." },
      { status: 500 },
    );
  const { user } = ctx;
  const owned = ctx.sites.filter((s) => s.role === "owner");
  const ownedIds = new Set(owned.map((s) => s.id));
  const email = user.email?.toLowerCase();
  const body = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      createdAt: user.created_at,
      lastSignInAt: user.last_sign_in_at ?? null,
      signInMethods: [
        ...new Set((user.identities ?? []).map((i) => i.provider)),
      ],
      trialEndsAt: ctx.account?.trial_end ?? null,
      websiteAllowance: ctx.siteLimit,
    },
    aboutYou: ctx.profile ?? null,
    websites: owned.map(({ role: _role, ...site }) => ({
      ...site,
      team: (members.data ?? [])
        .filter((m) => m.workspace_id === site.id)
        .map(({ email, role, created_at }) => ({ email, role, created_at })),
      invitations: (invites.data ?? [])
        .filter((i) => i.workspace_id === site.id)
        .map(({ email, role, created_at, expires_at }) => ({
          email,
          role,
          created_at,
          expires_at,
        })),
    })),
    sharedWithYou: ctx.sites
      .filter((s) => !ownedIds.has(s.id))
      .map((s) => ({ hostname: s.hostname, role: s.role })),
    invitationsToYou: (invites.data ?? [])
      .filter((i) => i.email === email)
      .map(({ hostname, role, invited_by_email, expires_at }) => ({
        hostname,
        role,
        invitedBy: invited_by_email,
        expires_at,
      })),
  };
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="seofonic-data-${day}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
