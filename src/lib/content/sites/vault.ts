/**
 * Site-builder sign-in details are kept encrypted (AES-256-GCM) inside the
 * workspace, bound to that workspace and that builder, so a copy can't be
 * moved to another workspace and read there. The key lives only in the
 * server's environment: PUBLISHING_ENCRYPTION_KEY, 32 random bytes in base64.
 */
import { open, seal } from "@/lib/seo/console";
import type { SiteBuilder } from "@/lib/types";
import { SiteError } from "./http";

export function publishingKey(env: Record<string, string | undefined> = process.env): Buffer | null {
  const key = Buffer.from(env.PUBLISHING_ENCRYPTION_KEY?.trim() ?? "", "base64");
  return key.length === 32 ? key : null;
}

export const KEY_MISSING =
  "Ready-made site connections are switched off until the PUBLISHING_ENCRYPTION_KEY setting is added on the server. The webhook and posting by hand still work.";

const context = (workspaceId: string, kind: SiteBuilder) => JSON.stringify(["seofonic-publishing", workspaceId, kind]);

export function sealCredential(
  secret: Record<string, string>,
  workspaceId: string,
  kind: SiteBuilder,
  key: Buffer | null = publishingKey(),
): string {
  if (!key) throw new SiteError(KEY_MISSING, 503);
  return seal(JSON.stringify(secret), key, context(workspaceId, kind));
}

export function openCredential(
  sealed: string,
  workspaceId: string,
  kind: SiteBuilder,
  key: Buffer | null = publishingKey(),
): Record<string, string> {
  if (!key) throw new SiteError(KEY_MISSING, 503);
  try {
    const value = JSON.parse(open(sealed, key, context(workspaceId, kind))) as unknown;
    if (!value || typeof value !== "object") throw new Error("bad");
    return value as Record<string, string>;
  } catch {
    throw new SiteError("Seofonic can’t read the saved sign-in details any more. Connect the site again under “Where articles go”.");
  }
}
