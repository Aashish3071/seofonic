/**
 * Checks that compare the pages of one whole-site check with each other:
 * links to pages that answer with an error, links through redirects, pages
 * nothing links to, copied titles, descriptions and text, canonical tags
 * that point at a bad page, and hreflang tags.
 *
 * Every check only speaks about the pages the crawl actually read. A link to
 * a page that wasn't read is never called broken, and "nothing links here"
 * is only said when the crawl read every page it found. When a check can't
 * tell, it says "unknown" and why, instead of guessing.
 */
import type { CheerioAPI } from "cheerio";
import type { AuditReport, CrossPageCheck, PageLinkFacts, SiteCheck } from "@/lib/types";
import { siteHost } from "@/lib/site";
import { readableText } from "./ai-readiness";

const MAX_LINKS = 300;
const MAX_HREFLANG = 50;
const MAX_ITEMS = 20;
const MAX_RELATED = 10;
const MAX_REDIRECTS = 200;
/** Shorter pages are too thin to call one a copy of another. */
const MIN_WORDS_FOR_COPY = 50;
const OLDER_CHECK = "This check needs a newer website check. Run “Check the whole site again” to fill it in.";

/** The path a page is known by: no query, no fragment, no trailing slash except the root. */
export function pathKey(url: string): string {
  const path = new URL(url).pathname;
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

/** Two short, independent string hashes, so a clash between two different pages is very unlikely. */
function fingerprint(text: string): string {
  let a = 5381;
  let b = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = ((a << 5) + a + c) | 0;
    b = Math.imul(b ^ c, 0x01000193);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + text.length.toString(36);
}

/** Reads what the checks across pages need from one page. */
export function readLinkFacts($: CheerioAPI, url: string, statusCode: number): PageLinkFacts {
  const host = siteHost(url);
  const links = new Set<string>();
  $("a[href]").each((_, el) => {
    if (links.size >= MAX_LINKS) return false;
    const href = ($(el).attr("href") ?? "").trim();
    if (!href || /^(#|mailto:|tel:|javascript:|data:)/i.test(href)) return;
    try {
      const u = new URL(href, url);
      // Links with a query string can show other content, so they aren't compared.
      if (!/^https?:$/.test(u.protocol) || siteHost(u.href) !== host || u.search) return;
      links.add(pathKey(u.href));
    } catch {
      // ignore malformed links
    }
  });
  const hreflang: { lang: string; href: string }[] = [];
  $('link[rel~="alternate"][hreflang]').each((_, el) => {
    if (hreflang.length >= MAX_HREFLANG) return false;
    const lang = ($(el).attr("hreflang") ?? "").trim();
    const href = ($(el).attr("href") ?? "").trim();
    if (!lang || !href) return;
    try {
      const u = new URL(href, url);
      u.hash = "";
      hreflang.push({ lang, href: u.href });
    } catch {
      hreflang.push({ lang, href });
    }
  });
  const text = readableText($).toLowerCase();
  const words = text ? text.split(" ").length : 0;
  return {
    statusCode,
    links: [...links],
    hreflang,
    textHash: statusCode >= 200 && statusCode < 300 && words >= MIN_WORDS_FOR_COPY ? fingerprint(text) : null,
  };
}

/** The language codes hreflang accepts: "x-default", or a language with an optional script and region. */
export function validHreflang(code: string): boolean {
  return /^(x-default|[a-z]{2,3}(-[a-z]{4})?(-([a-z]{2}|\d{3}))?)$/i.test(code);
}

interface Page {
  url: string;
  key: string;
  report: AuditReport;
  status: number;
  noindex: boolean;
  /** The page's canonical target as a path on this site, null when it points elsewhere or has none. */
  canonicalKey: string | null;
  canonicalOther: boolean;
}

const ok = (p: Page) => p.status >= 200 && p.status < 300;
/** A page that should rank on its own: answers 200, isn't noindex, and doesn't hand off to another page. */
const standsAlone = (p: Page) => ok(p) && !p.noindex && !p.canonicalOther;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function check(
  base: Pick<CrossPageCheck, "id" | "label" | "severity" | "fix" | "effort">,
  rest: Pick<CrossPageCheck, "status" | "evidence"> & Partial<Pick<CrossPageCheck, "count" | "items">>,
): CrossPageCheck {
  const items = (rest.items ?? []).slice(0, MAX_ITEMS).map((i) => ({ ...i, related: i.related.slice(0, MAX_RELATED) }));
  return { ...base, ...rest, count: rest.count ?? rest.items?.length ?? 0, items };
}

/** Groups pages that share a value; only groups of two or more. */
function sameValue(pages: Page[], value: (p: Page) => string | null) {
  const groups = new Map<string, Page[]>();
  for (const p of pages) {
    const v = value(p);
    if (!v) continue;
    groups.set(v, [...(groups.get(v) ?? []), p]);
  }
  return [...groups.values()].filter((g) => g.length > 1).sort((a, b) => b.length - a.length);
}

/** Runs every check across pages on one whole-site check. */
export function crossPageChecks(site: Pick<SiteCheck, "pages" | "found" | "redirects" | "complete">): CrossPageCheck[] {
  const pages: Page[] = [];
  const seenKeys = new Set<string>();
  for (const report of site.pages) {
    let key: string;
    try {
      key = pathKey(report.url);
    } catch {
      continue;
    }
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    let canonicalKey: string | null = null;
    let canonicalOther = false;
    const raw = report.pageSummary.canonical;
    if (raw) {
      try {
        const c = new URL(raw, report.url);
        if (siteHost(c.href) === siteHost(report.url)) {
          canonicalKey = pathKey(c.href);
          canonicalOther = canonicalKey !== key || !!c.search;
        } else canonicalOther = true;
      } catch {
        // an unreadable canonical has its own page check
      }
    }
    pages.push({
      url: report.url,
      key,
      report,
      status: report.linkFacts?.statusCode ?? 0,
      noindex: !!report.signals?.noindex,
      canonicalKey,
      canonicalOther,
    });
  }
  const withFacts = pages.filter((p) => p.report.linkFacts);
  const byKey = new Map(pages.map((p) => [p.key, p]));
  const n = pages.length;
  const readLine = `among the ${plural(n, "page", "pages")} Seofonic read`;

  // Who links to each path, from the pages that kept their links.
  const inbound = new Map<string, Set<string>>();
  for (const p of withFacts)
    for (const link of p.report.linkFacts!.links ?? []) {
      if (link === p.key) continue;
      const set = inbound.get(link) ?? new Set<string>();
      set.add(p.url);
      inbound.set(link, set);
    }
  const linkedFrom = (key: string) => [...(inbound.get(key) ?? [])];
  const haveLinks = withFacts.length > 0 && withFacts.some((p) => p.report.linkFacts!.links !== undefined);

  const results: CrossPageCheck[] = [];

  // 1. Links to pages that answer with an error.
  {
    const base = {
      id: "xp-broken-links" as const,
      label: "Internal links to pages that answer with an error",
      severity: "high" as const,
      fix: "Point each link at the page that replaced it, or remove the link. If the page moved, add a redirect from the old address.",
      effort: "low" as const,
    };
    if (!haveLinks) results.push(check(base, { status: "unknown", evidence: OLDER_CHECK }));
    else {
      const broken = pages.filter((p) => p.report.linkFacts && p.status >= 400).map((p) => ({ p, from: linkedFrom(p.key) }))
        .filter((b) => b.from.length);
      const links = broken.reduce((s, b) => s + b.from.length, 0);
      results.push(
        broken.length
          ? check(base, {
              status: "fail",
              count: broken.length,
              evidence: `${plural(links, "link", "links")} ${readLine} lead to ${plural(broken.length, "page that answers", "pages that answer")} with an error.`,
              items: broken.map((b) => ({ url: b.p.url, detail: `Answers HTTP ${b.p.status}. Linked from ${plural(b.from.length, "page", "pages")}.`, related: b.from })),
            })
          : check(base, {
              status: "pass",
              evidence: `No link ${readLine} leads to a page that answered with an error. Links to pages this check didn’t read aren’t tested.`,
            }),
      );
    }
  }

  // 2. Links that go through a redirect.
  {
    const base = {
      id: "xp-redirect-links" as const,
      label: "Internal links that go through a redirect",
      severity: "low" as const,
      fix: "Change each link to the final address, so visitors and crawlers skip the extra hop.",
      effort: "low" as const,
    };
    if (!haveLinks || site.redirects === undefined) results.push(check(base, { status: "unknown", evidence: OLDER_CHECK }));
    else {
      const hops = new Map<string, string>();
      for (const r of site.redirects) {
        try {
          const from = pathKey(r.from);
          const to = pathKey(r.to);
          if (from !== to) hops.set(from, r.to);
        } catch {
          // ignore malformed entries
        }
      }
      const found = [...hops].map(([from, to]) => ({ from, to, pagesLinking: linkedFrom(from) })).filter((h) => h.pagesLinking.length);
      results.push(
        found.length
          ? check(base, {
              status: "fail",
              count: found.length,
              evidence: `${plural(found.length, "address", "addresses")} linked ${readLine} redirected to another page when Seofonic read them.`,
              items: found.map((h) => ({ url: h.to, detail: `${h.from} redirects to ${pathKey(h.to)}.`, related: h.pagesLinking })),
            })
          : check(base, {
              status: "pass",
              evidence: `No link ${readLine} went through a redirect that the crawl followed.`,
            }),
      );
    }
  }

  // 3. Pages nothing links to.
  {
    const base = {
      id: "xp-orphans" as const,
      label: "Pages no other page links to",
      severity: "medium" as const,
      fix: "Link to each page from a related page or menu, so visitors and search engines can reach it without the sitemap.",
      effort: "low" as const,
    };
    if (!haveLinks || site.complete === undefined) results.push(check(base, { status: "unknown", evidence: OLDER_CHECK }));
    else if (!site.complete)
      results.push(
        check(base, {
          status: "unknown",
          evidence: `Seofonic read ${n} of the ${site.found} pages it found, so a page may have links from pages it didn’t read. This check runs when one crawl reads every page found.`,
        }),
      );
    else {
      const home = pages[0]?.key;
      const orphans = pages.filter((p) => p.key !== home && standsAlone(p) && p.report.linkFacts && !linkedFrom(p.key).length);
      results.push(
        orphans.length
          ? check(base, {
              status: "fail",
              count: orphans.length,
              evidence: `${plural(orphans.length, "page has", "pages have")} no links from any of the other ${n - 1} pages on the site.`,
              items: orphans.map((p) => ({ url: p.url, detail: "No other page links here.", related: [] })),
            })
          : check(base, { status: "pass", evidence: `Every page is linked from at least one of the other ${n - 1} pages.` }),
      );
    }
  }

  // 4 and 5. Pages sharing a title or a description.
  const candidates = pages.filter(standsAlone);
  for (const which of ["title", "description"] as const) {
    const base = which === "title"
      ? {
          id: "xp-dup-titles" as const,
          label: "Pages with the same title",
          severity: "medium" as const,
          fix: "Give each page a title that names what only that page covers, so search results can tell them apart.",
          effort: "low" as const,
        }
      : {
          id: "xp-dup-descriptions" as const,
          label: "Pages with the same meta description",
          severity: "low" as const,
          fix: "Write a description for each page that sums up that page alone.",
          effort: "low" as const,
        };
    const value = (p: Page) => {
      const v = (which === "title" ? p.report.pageSummary.title : p.report.pageSummary.metaDescription).replace(/\s+/g, " ").trim().toLowerCase();
      return v || null;
    };
    const groups = sameValue(candidates, value);
    const affected = groups.reduce((s, g) => s + g.length, 0);
    results.push(
      candidates.length < 2
        ? check(base, { status: "unknown", evidence: "Fewer than two pages could be compared." })
        : groups.length
          ? check(base, {
              status: "fail",
              count: affected,
              evidence: `${plural(affected, "page shares", "pages share")} a ${which} with another page, in ${plural(groups.length, "group", "groups")}, ${readLine}.`,
              items: groups.map((g) => ({
                url: g[0].url,
                detail: `“${which === "title" ? g[0].report.pageSummary.title : g[0].report.pageSummary.metaDescription}” is used on ${g.length} pages.`,
                related: g.slice(1).map((p) => p.url),
              })),
            })
          : check(base, { status: "pass", evidence: `Every ${which} is different ${readLine}.` }),
    );
  }

  // 6. Pages whose text is a word-for-word copy of another page.
  {
    const base = {
      id: "xp-dup-content" as const,
      label: "Pages with word-for-word the same text",
      severity: "medium" as const,
      fix: "Keep one page and redirect the others to it, or point their canonical tag at it. If both are needed, rewrite one so it says something the other doesn’t.",
      effort: "medium" as const,
    };
    const hashed = candidates.filter((p) => p.report.linkFacts);
    if (!hashed.length) results.push(check(base, { status: "unknown", evidence: OLDER_CHECK }));
    else {
      const groups = sameValue(hashed, (p) => p.report.linkFacts!.textHash);
      const affected = groups.reduce((s, g) => s + g.length, 0);
      results.push(
        groups.length
          ? check(base, {
              status: "fail",
              count: affected,
              evidence: `${plural(affected, "page has", "pages have")} exactly the same readable text as another page ${readLine}. Pages under ${MIN_WORDS_FOR_COPY} words aren’t compared.`,
              items: groups.map((g) => ({ url: g[0].url, detail: `Same text on ${g.length} pages.`, related: g.slice(1).map((p) => p.url) })),
            })
          : check(base, {
              status: "pass",
              evidence: `No two pages ${readLine} have exactly the same text. Close but not identical copies aren’t checked yet.`,
            }),
      );
    }
  }

  // 7. Canonical tags that point at a page that can't be the main one.
  {
    const base = {
      id: "xp-canonical-targets" as const,
      label: "Canonical tags that point at an error, noindex or redirected page",
      severity: "high" as const,
      fix: "Point each canonical tag at the page you want listed: one that answers normally, may be listed, and doesn’t redirect or point its own canonical elsewhere.",
      effort: "low" as const,
    };
    const hops = new Set((site.redirects ?? []).flatMap((r) => {
      try {
        return pathKey(r.from) !== pathKey(r.to) ? [pathKey(r.from)] : [];
      } catch {
        return [];
      }
    }));
    const bad: { p: Page; why: string; target: string }[] = [];
    let tested = 0;
    for (const p of pages) {
      if (!p.canonicalKey || p.canonicalKey === p.key) continue;
      const t = byKey.get(p.canonicalKey);
      if (hops.has(p.canonicalKey)) {
        tested += 1;
        bad.push({ p, why: "redirects to another page", target: p.canonicalKey });
        continue;
      }
      if (!t) continue; // not read in this check: not tested
      tested += 1;
      if (t.report.linkFacts && t.status >= 300) bad.push({ p, why: `answers HTTP ${t.status}`, target: t.url });
      else if (t.noindex) bad.push({ p, why: "tells search engines not to list it", target: t.url });
      else if (t.canonicalOther) bad.push({ p, why: "points its own canonical tag at yet another page", target: t.url });
    }
    results.push(
      bad.length
        ? check(base, {
            status: "fail",
            count: bad.length,
            evidence: `${plural(bad.length, "page points its", "pages point their")} canonical tag at a page that can’t be the one search engines list.`,
            items: bad.map((b) => ({ url: b.p.url, detail: `Its canonical page ${b.why}.`, related: [b.target] })),
          })
        : check(base, {
            status: "pass",
            evidence: tested
              ? `${plural(tested, "canonical tag points", "canonical tags point")} at another page Seofonic read, and each of those pages can be listed.`
              : "No page points its canonical tag at another page Seofonic read.",
          }),
    );
  }

  // 8. hreflang tags.
  {
    const base = {
      id: "xp-hreflang" as const,
      label: "hreflang tags (pages in other languages or countries)",
      severity: "medium" as const,
      fix: "Every page in a language set should list every version, itself included, with valid codes like “en”, “en-GB” or “x-default”, and each version should list the others back.",
      effort: "medium" as const,
    };
    const tagged = withFacts.filter((p) => p.report.linkFacts!.hreflang?.length);
    if (!haveLinks) results.push(check(base, { status: "unknown", evidence: OLDER_CHECK }));
    else if (!tagged.length)
      results.push(
        check(base, {
          status: "not_applicable",
          evidence: `No page ${readLine} uses hreflang. It’s only needed when the site has versions of pages in other languages or for other countries.`,
        }),
      );
    else {
      const items: CrossPageCheck["items"] = [];
      for (const p of tagged) {
        const tags = p.report.linkFacts!.hreflang!;
        const problems: string[] = [];
        const related: string[] = [];
        const invalid = tags.filter((t) => !validHreflang(t.lang)).map((t) => t.lang);
        if (invalid.length) problems.push(`Language codes that aren’t valid: ${[...new Set(invalid)].join(", ")}.`);
        const keyOf = (href: string) => {
          try {
            return siteHost(href) === siteHost(p.url) ? pathKey(href) : null;
          } catch {
            return null;
          }
        };
        if (!tags.some((t) => keyOf(t.href) === p.key)) problems.push("Doesn’t list itself among its language versions.");
        for (const t of tags) {
          const k = keyOf(t.href);
          if (!k || k === p.key) continue;
          const target = byKey.get(k);
          if (!target?.report.linkFacts) continue; // not read: not tested
          if (target.status >= 300) {
            problems.push(`The “${t.lang}” version answers HTTP ${target.status}.`);
            related.push(target.url);
          } else if (target.noindex) {
            problems.push(`The “${t.lang}” version tells search engines not to list it.`);
            related.push(target.url);
          } else if (!(target.report.linkFacts.hreflang ?? []).some((b) => keyOf(b.href) === p.key)) {
            problems.push(`The “${t.lang}” version doesn’t list this page back.`);
            related.push(target.url);
          }
        }
        if (problems.length) items.push({ url: p.url, detail: problems.join(" "), related });
      }
      results.push(
        items.length
          ? check(base, {
              status: "fail",
              count: items.length,
              evidence: `${plural(items.length, "page has", "pages have")} hreflang problems, out of ${tagged.length} that use hreflang. Versions on other websites, and pages this check didn’t read, aren’t tested.`,
              items,
            })
          : check(base, {
              status: "pass",
              evidence: `The ${plural(tagged.length, "page", "pages")} that use hreflang list themselves, use valid codes, and are listed back by the versions Seofonic read.`,
            }),
      );
    }
  }

  return results;
}

/** Keeps redirects that matter for the checks, at most 200. */
export function keepRedirects(list: { from: string; to: string }[]) {
  const out = new Map<string, { from: string; to: string }>();
  for (const r of list) {
    try {
      if (pathKey(r.from) !== pathKey(r.to) && !out.has(pathKey(r.from))) out.set(pathKey(r.from), r);
    } catch {
      // ignore malformed entries
    }
    if (out.size >= MAX_REDIRECTS) break;
  }
  return [...out.values()];
}

/**
 * Adds the checks across pages to a finished whole-site check, then drops
 * the link lists they read so the saved check stays small.
 */
export function withCrossPage<T extends SiteCheck>(site: T): T {
  const crossPage = crossPageChecks(site);
  const pages = site.pages.map((p) =>
    p.linkFacts ? { ...p, linkFacts: { statusCode: p.linkFacts.statusCode, textHash: p.linkFacts.textHash } } : p,
  );
  return { ...site, pages, crossPage };
}
