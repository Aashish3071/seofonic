/** Word helpers shared by the rules that compare queries, prompts and headings. */

const STOP = new Set(
  "a an and are as at be best by can do does for from get how i in is it me my near of on or the to what where which who why with you your top good".split(
    " ",
  ),
);

/** Lower-case content words, with a simple plural trim ("cakes" -> "cake"). */
export function contentWords(text: string): string[] {
  return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((w) => !STOP.has(w) && w.length > 1)
    .map((w) => (w.length > 4 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
}

export function jaccard(a: string[], b: string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  if (!A.size && !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter += 1;
  return inter / (A.size + B.size - inter);
}

/** Share of the first list's words found in the second. */
export function coverage(of: string[], within: string[]): number {
  const A = new Set(of);
  if (!A.size) return 0;
  const B = new Set(within);
  let hit = 0;
  for (const w of A) if (B.has(w)) hit += 1;
  return hit / A.size;
}

export function hostOf(url: string): string {
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : "https://" + url).hostname
      .toLowerCase()
      .replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Same site when one host equals or is a subdomain of the other. */
export function sameSite(a: string, b: string): boolean {
  const x = hostOf(a);
  const y = hostOf(b);
  return !!x && !!y && (x === y || x.endsWith("." + y) || y.endsWith("." + x));
}

export function pathOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}
