export function siteHost(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}
export function siteUrl(input: string) {
  const url = new URL(/^https?:\/\//i.test(input) ? input : "https://" + input);
  if (
    !/^https?:$/.test(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
      siteHost(url.href),
    )
  )
    throw Error("Use a public website domain");
  return new URL(url.origin);
}
/**
 * Whether a checked page belongs to a workspace's website. "www." is ignored,
 * so www.example.com and example.com are the same website.
 */
export function onWorkspaceSite(workspaceHost: string, pageUrl: string) {
  try {
    return siteHost(pageUrl) === workspaceHost.replace(/^www\./, "");
  } catch {
    return false;
  }
}

/** Keep a registered www origin, but never crawl an unrelated saved URL. */
export function workspaceOrigin(hostname: string, saved?: string) {
  if (saved && onWorkspaceSite(hostname, saved)) {
    const url = new URL(saved);
    if (/^https?:$/.test(url.protocol) && !url.username && !url.password) return url.origin;
  }
  return "https://" + hostname;
}
