export function hostName(input: string) {
  try {
    const url = new URL(
      /^https?:\/\//i.test(input) ? input : "https://" + input,
    );
    const host = url.hostname
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/\.$/, "");
    return host.includes(".") && !url.username && !url.password ? host : "";
  } catch {
    return "";
  }
}
export function reviewAnswer(text: string, name: string, domain: string) {
  const host = hostName(domain.trim());
  const links = text.match(/https?:\/\/[^\s<>"'\])]+/gi) ?? [];
  const sources = [...new Set(links.map(hostName).filter(Boolean))];
  const brand = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const mentions = brand
    ? (
        text
          .replace(/https?:\/\/\S+/gi, " ")
          .match(
            new RegExp(
              "(?<![\\p{L}\\p{N}])" + brand + "(?![\\p{L}\\p{N}])",
              "giu",
            ),
          ) ?? []
      ).length
    : 0;
  return {
    mentions,
    sources,
    linked: !!host && sources.some((s) => s === host || s.endsWith("." + host)),
  };
}
