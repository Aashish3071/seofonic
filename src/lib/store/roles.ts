// Pure helpers for website roles, kept apart from the database code so they
// can be unit tested. The database's row policies are what enforce access.
export type Role = "owner" | "editor" | "viewer";

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

export function canEdit(role: Role) {
  return role === "owner" || role === "editor";
}

/** The website to show: the one asked for, else the first owned, else the first shared. */
export function pickSite<T extends { id: string; role: Role }>(
  sites: T[],
  wanted?: string | null,
) {
  return (
    sites.find((s) => s.id === wanted) ??
    sites.find((s) => s.role === "owner") ??
    sites[0] ??
    null
  );
}

/** Normalises an invited email address, or returns null when it isn't one. */
export function inviteEmail(value: unknown) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254
    ? email
    : null;
}

/** Only these paths may follow a sign-in link. */
export function safeNext(value: string | undefined) {
  return value === "/app/account" ? value : "/app";
}
