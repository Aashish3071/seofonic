import { resolveTxt } from "node:dns/promises";

/** True when the site's DNS has the _seofonic TXT record with this workspace's code. */
export async function ownsDomain(hostname: string, challenge: string) {
  const records = await resolveTxt("_seofonic." + hostname).catch(() => []);
  return records.some((parts) => parts.join("") === "seofonic=" + challenge);
}
