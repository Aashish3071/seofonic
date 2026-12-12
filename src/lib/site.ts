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
