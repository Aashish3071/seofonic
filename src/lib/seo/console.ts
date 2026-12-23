import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { adminClient } from "@/lib/store/admin";

export const callbackPath = "/api/search-console/callback";
export const consoleScope = "https://www.googleapis.com/auth/webmasters.readonly";
export const flowCookie = "__Host-sf-search";
const table = "seofonic_search_connections";

export function consoleConfig(env: Record<string,string | undefined> = process.env) {
  if (!!env.GSC_CLIENT_ID !== !!env.GSC_CLIENT_SECRET) return null;
  const id = (env.GSC_CLIENT_ID || env.GOOGLE_ADS_CLIENT_ID)?.trim();
  const secret = (env.GSC_CLIENT_SECRET || env.GOOGLE_ADS_CLIENT_SECRET)?.trim();
  const key = Buffer.from(env.GSC_ENCRYPTION_KEY ?? "", "base64");
  if (!id || !secret || key.length !== 32) return null;
  return {id, secret, key};
}

export function seal(value: string, key: Buffer, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}

export function open(value: string, key: Buffer, context: string) {
  const data = Buffer.from(value, "base64url");
  const decipher = createDecipheriv("aes-256-gcm", key, data.subarray(0,12));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(data.subarray(12,28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
}

/**
 * Swap a code or refresh token for an access token. The grant must include
 * `scope`, so consent given for one Google product never stands in for another.
 */
export async function exchange(config: NonNullable<ReturnType<typeof consoleConfig>>, fields: Record<string,string>,
  scope = consoleScope, product = "Search Console") {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", body: new URLSearchParams({...fields, client_id: config.id, client_secret: config.secret}),
    cache: "no-store", signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error(`Reconnect Google ${product} to refresh access.`);
  const result = await res.json();
  if (!result.access_token || (result.scope && !result.scope.split(" ").includes(scope)))
    throw Error(`Google did not grant read access to ${product}.`);
  return result as {access_token: string; refresh_token?: string};
}

export async function saveConnection(id: string, property: string, refresh?: string) {
  const db = adminClient();
  const config = consoleConfig();
  if (!db || !config) throw Error("Search Console setup is incomplete.");
  const store = db.from(table);
  const {error} = refresh ? await store.upsert({
    workspace_id: id, property, ciphertext: seal(refresh,config.key,JSON.stringify([id,property])),
  }) : await store.delete().eq("workspace_id",id);
  if (error) throw Error("Could not save the Search Console connection.");
}

// Only called after the workspace and domain have been verified by the server.
export async function connection(id: string, property: string, checkOnly = false) {
  const config = consoleConfig();
  const db = adminClient();
  if (!config || !db) return null;
  const {data,error} = await db.from(table).select("property,ciphertext").eq("workspace_id", id).maybeSingle();
  if (error) throw Error("Search Console storage is unavailable.");
  if (!data) return null;
  if (checkOnly) return data.property as string;
  if (data.property !== property) throw Error("Reconnect Google for the selected property.");
  let refresh: string;
  try {
    refresh = open(data.ciphertext,config.key,JSON.stringify([id,property]));
  } catch {
    throw Error("Reconnect Search Console for this website.");
  }
  return (await exchange(config,{grant_type: "refresh_token", refresh_token: refresh})).access_token;
}
