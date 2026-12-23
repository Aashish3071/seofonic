import { describe, expect, it } from "vitest";
import * as cheerio from "cheerio";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import { crossPageChecks, readLinkFacts, validHreflang, withCrossPage } from "@/lib/crawler/crossPage";
import { crawlSite } from "@/lib/crawler/site";
import { analyse } from "@/lib/engine/run";
import { T9 } from "@/lib/engine/rules/traditional";
import { bakeryWith } from "@/lib/engine/__fixtures__/bakery";
import type { AuditReport, CrossPageCheck, SiteCheck } from "@/lib/types";

const SITE = "https://www.shop.example";
const WORDS = Array.from({ length: 80 }, (_, i) => `word${i}`).join(" ");

function html(o: {
  title?: string;
  description?: string;
  canonical?: string;
  links?: string[];
  hreflang?: [string, string][];
  noindex?: boolean;
  body?: string;
}) {
  return `<!doctype html><html><head>
    <title>${o.title ?? "A page"}</title>
    ${o.description ? `<meta name="description" content="${o.description}">` : ""}
    ${o.canonical ? `<link rel="canonical" href="${o.canonical}">` : ""}
    ${o.noindex ? `<meta name="robots" content="noindex">` : ""}
    ${(o.hreflang ?? []).map(([l, h]) => `<link rel="alternate" hreflang="${l}" href="${h}">`).join("")}
  </head><body><h1>Heading</h1><p>${o.body ?? WORDS + " " + (o.title ?? "")}</p>
    ${(o.links ?? []).map((l) => `<a href="${l}">link</a>`).join("")}
  </body></html>`;
}

function page(path: string, o: Parameters<typeof html>[0] = {}, statusCode = 200): AuditReport {
  return analyzeHtmlForAudit({ url: SITE + path, html: html(o), statusCode, loadTimeMs: 100 }).report;
}

function site(pages: AuditReport[], extra: Partial<SiteCheck> = {}): SiteCheck {
  return {
    checkedAt: "2026-12-23T10:00:00.000Z",
    startUrl: SITE + "/",
    sitemap: null,
    found: pages.length,
    limit: 100,
    pages,
    skipped: [],
    complete: true,
    redirects: [],
    ...extra,
  };
}

const byId = (checks: CrossPageCheck[], id: CrossPageCheck["id"]) => checks.find((c) => c.id === id)!;

describe("what a page gives the checks across pages", () => {
  it("reads same-site links by path, hreflang tags and a text fingerprint", () => {
    const $ = cheerio.load(
      html({
        links: ["/about/", "https://shop.example/contact#form", "/search?q=x", "https://other.example/x", "mailto:a@b.c"],
        hreflang: [["en", "/"], ["de", "https://www.shop.example/de"]],
      }),
    );
    const facts = readLinkFacts($, SITE + "/", 200);
    expect(facts.links).toEqual(["/about", "/contact"]);
    expect(facts.hreflang).toEqual([
      { lang: "en", href: SITE + "/" },
      { lang: "de", href: SITE + "/de" },
    ]);
    expect(facts.textHash).toMatch(/^[a-z0-9]+$/);
  });

  it("doesn't fingerprint short pages or error pages", () => {
    expect(readLinkFacts(cheerio.load(html({ body: "Too short" })), SITE + "/", 200).textHash).toBeNull();
    expect(readLinkFacts(cheerio.load(html({})), SITE + "/", 404).textHash).toBeNull();
  });

  it("knows valid hreflang codes", () => {
    for (const ok of ["en", "en-GB", "zh-Hant-TW", "es-419", "x-default"]) expect(validHreflang(ok)).toBe(true);
    for (const bad of ["english", "en_GB", "uk-UA-x", ""]) expect(validHreflang(bad)).toBe(false);
  });
});

describe("checks across pages", () => {
  it("passes a clean site and says hreflang isn't used", () => {
    const checks = crossPageChecks(
      site([
        page("/", { title: "Home of the shop", description: "Home description", links: ["/a", "/b"] }),
        page("/a", { title: "Page A title", description: "About page A", links: ["/", "/b"] }),
        page("/b", { title: "Page B title", description: "About page B", links: ["/", "/a"] }),
      ]),
    );
    expect(checks.map((c) => c.id)).toHaveLength(8);
    for (const c of checks) expect(c.status, c.id).toBe(c.id === "xp-hreflang" ? "not_applicable" : "pass");
  });

  it("finds links to error pages and names the pages that link to them", () => {
    const checks = crossPageChecks(
      site([
        page("/", { title: "Home", links: ["/gone", "/a"] }),
        page("/a", { title: "Page A", links: ["/gone"] }),
        page("/gone", { title: "Not found" }, 404),
      ]),
    );
    const broken = byId(checks, "xp-broken-links");
    expect(broken.status).toBe("fail");
    expect(broken.evidence).toContain("2 links");
    expect(broken.items[0]).toMatchObject({ url: SITE + "/gone", related: [SITE + "/", SITE + "/a"] });
    expect(broken.items[0].detail).toContain("404");
  });

  it("finds links that go through a redirect the crawl followed", () => {
    const checks = crossPageChecks(
      site([page("/", { title: "Home", links: ["/old", "/new"] }), page("/new", { title: "New page", links: ["/"] })], {
        redirects: [{ from: SITE + "/old", to: SITE + "/new" }],
      }),
    );
    const hops = byId(checks, "xp-redirect-links");
    expect(hops.status).toBe("fail");
    expect(hops.items[0]).toMatchObject({ url: SITE + "/new", related: [SITE + "/"] });
  });

  it("only calls a page unlinked when the crawl read every page it found", () => {
    const pages = [
      page("/", { title: "Home", links: ["/a"] }),
      page("/a", { title: "Page A", links: ["/"] }),
      page("/lonely", { title: "Lonely page" }),
    ];
    const full = byId(crossPageChecks(site(pages)), "xp-orphans");
    expect(full.status).toBe("fail");
    expect(full.items.map((i) => i.url)).toEqual([SITE + "/lonely"]);

    const partial = byId(crossPageChecks(site(pages, { complete: false, found: 40 })), "xp-orphans");
    expect(partial.status).toBe("unknown");
    expect(partial.evidence).toContain("read 3 of the 40 pages");
  });

  it("groups pages that share a title, a description or their whole text", () => {
    const checks = crossPageChecks(
      site([
        page("/", { title: "Home", description: "Fresh cakes daily", links: ["/a", "/b"], body: WORDS + " one" }),
        page("/a", { title: "Cakes", description: "Fresh cakes daily", links: ["/"], body: WORDS + " same" }),
        page("/b", { title: "Cakes", description: "Other words here", links: ["/"], body: WORDS + " same" }),
      ]),
    );
    const titles = byId(checks, "xp-dup-titles");
    expect(titles.status).toBe("fail");
    expect(titles.items[0]).toMatchObject({ url: SITE + "/a", related: [SITE + "/b"] });
    expect(byId(checks, "xp-dup-descriptions").items[0]).toMatchObject({ url: SITE + "/", related: [SITE + "/a"] });
    expect(byId(checks, "xp-dup-content").items[0]).toMatchObject({ url: SITE + "/a", related: [SITE + "/b"] });
  });

  it("leaves out pages that already point their canonical tag elsewhere", () => {
    const checks = crossPageChecks(
      site([
        page("/", { title: "Home", links: ["/a", "/b"] }),
        page("/a", { title: "Cakes", links: ["/"], body: WORDS + " same" }),
        page("/b", { title: "Cakes", canonical: SITE + "/a", links: ["/"], body: WORDS + " same" }),
      ]),
    );
    expect(byId(checks, "xp-dup-titles").status).toBe("pass");
    expect(byId(checks, "xp-dup-content").status).toBe("pass");
  });

  it("finds canonical tags that point at a noindex, error or redirected page", () => {
    const checks = crossPageChecks(
      site(
        [
          page("/", { title: "Home", links: ["/a", "/b", "/c", "/hidden"] }),
          page("/a", { title: "Page A", canonical: "/hidden", links: ["/"] }),
          page("/hidden", { title: "Hidden", noindex: true, links: ["/"] }),
          page("/b", { title: "Page B", canonical: SITE + "/moved", links: ["/"] }),
          page("/c", { title: "Page C", canonical: SITE + "/unread", links: ["/"] }),
        ],
        { redirects: [{ from: SITE + "/moved", to: SITE + "/a" }] },
      ),
    );
    const canon = byId(checks, "xp-canonical-targets");
    expect(canon.status).toBe("fail");
    expect(canon.items.map((i) => [i.url, i.detail])).toEqual([
      [SITE + "/a", "Its canonical page tells search engines not to list it."],
      [SITE + "/b", "Its canonical page redirects to another page."],
    ]);
  });

  it("checks hreflang: valid codes, a self link, and return links from versions it read", () => {
    const checks = crossPageChecks(
      site([
        page("/", { title: "Home", links: ["/de", "/fr"], hreflang: [["en", "/"], ["de", "/de"], ["fr", "/fr"]] }),
        page("/de", { title: "Startseite", links: ["/"], hreflang: [["de", "/de"], ["en", "/"]] }),
        page("/fr", { title: "Accueil", links: ["/"], hreflang: [["french", "/fr"]] }),
      ]),
    );
    const tags = byId(checks, "xp-hreflang");
    expect(tags.status).toBe("fail");
    const home = tags.items.find((i) => i.url === SITE + "/")!;
    expect(home.detail).toContain("“fr” version doesn’t list this page back");
    expect(home.related).toEqual([SITE + "/fr"]);
    expect(tags.items.find((i) => i.url === SITE + "/fr")!.detail).toContain("aren’t valid: french");
    expect(tags.items.some((i) => i.url === SITE + "/de")).toBe(false);
  });

  it("says a check needs a newer crawl when pages have no link facts", () => {
    const old = page("/", { title: "Home" });
    delete old.linkFacts;
    const checks = crossPageChecks(site([old, { ...old, url: SITE + "/a" }], { complete: undefined, redirects: undefined }));
    expect(byId(checks, "xp-broken-links").status).toBe("unknown");
    expect(byId(checks, "xp-orphans").status).toBe("unknown");
  });

  it("drops the link lists once the checks have read them", () => {
    const saved = withCrossPage(site([page("/", { title: "Home", links: ["/a"] }), page("/a", { title: "A page", links: ["/"] })]));
    expect(saved.crossPage).toHaveLength(8);
    expect(saved.pages[0].linkFacts).toEqual({ statusCode: 200, textHash: expect.any(String) });
  });
});

describe("the quick whole-site check", () => {
  it("records redirects, whether it read every page, and the checks across pages", async () => {
    const homeHtml = html({ title: "Home", links: ["/old", "/b"] });
    const home = analyzeHtmlForAudit({ url: SITE + "/", html: homeHtml, statusCode: 200, loadTimeMs: 1 });
    const pages: Record<string, { url: string; html: string; status: number }> = {
      [SITE + "/old"]: { url: SITE + "/new", html: html({ title: "New", links: ["/"] }), status: 200 },
      [SITE + "/b"]: { url: SITE + "/b", html: html({ title: "Missing" }), status: 404 },
    };
    const check = await crawlSite(SITE + "/", {
      fetchers: {
        auditHome: (async () => ({
          page: { finalUrl: SITE + "/", html: homeHtml, statusCode: 200, loadTimeMs: 1, robotsHeader: "" },
          ...home,
        })) as never,
        fetchText: async () => null,
        fetchHtml: async (url) => {
          const p = pages[url];
          return { finalUrl: p.url, html: p.html, statusCode: p.status, loadTimeMs: 1, robotsHeader: "" };
        },
      },
    });
    expect(check.complete).toBe(true);
    expect(check.redirects).toEqual([{ from: SITE + "/old", to: SITE + "/new" }]);
    expect(byId(check.crossPage!, "xp-redirect-links").status).toBe("fail");
    expect(byId(check.crossPage!, "xp-broken-links").items[0].url).toBe(SITE + "/b");
    expect(check.pages.every((p) => p.linkFacts?.links === undefined)).toBe(true);
  });
});

describe("rule T9: problems across pages in the Action list", () => {
  const checks = crossPageChecks(
    site([
      page("/", { title: "Home", links: ["/gone", "/a", "/b"] }),
      page("/a", { title: "Cakes", links: ["/"], body: WORDS + " first" }),
      page("/b", { title: "Cakes", links: ["/"], body: WORDS + " second" }),
      page("/gone", { title: "Not found" }, 404),
    ]),
  );

  it("can't run without a newer whole-site check", async () => {
    const a = await analyse(bakeryWith(() => {}), { today: "2026-12-03" });
    expect(a.ruleRuns.find((r) => r.ruleId === "T9")).toMatchObject({ status: "not_enough_data" });
  });

  it("turns each failed check into one action, with the pages as evidence", async () => {
    const a = await analyse(
      bakeryWith((d) => {
        d.crossPage = checks;
        d.crossPageCheckedAt = "2026-12-02T10:00:00.000Z";
      }),
      { today: "2026-12-03" },
    );
    const t9 = [...a.actions, ...a.worthALook].filter((r) => r.ruleId === "T9");
    expect(t9.map((r) => r.title).sort()).toEqual([
      "Fix links to 1 page that answers with an error",
      "Give 2 pages a title of their own",
    ]);
    const broken = t9.find((r) => r.title.startsWith("Fix links"))!;
    expect(broken.severity).toBe("high");
    expect(broken.evidence[0]).toMatchObject({ what: "/gone", source: "crawl", date: "2026-12-02" });
    expect("fact" in broken.evidence[0] && broken.evidence[0].fact).toContain("Pages involved: /");
  });

  it("gives the same finding id on the next check, so a fix can be confirmed", () => {
    const run = (c: CrossPageCheck[]) =>
      T9.run({ data: bakeryWith((d) => (d.crossPage = c)), end: null, window: null, pairs: [], curve: null });
    const one = run(checks);
    const two = run(checks);
    expect(one.status === "ran" && two.status === "ran" && one.findings.map((f) => f.id)).toEqual(
      two.status === "ran" ? two.findings.map((f) => f.id) : [],
    );
    const fixed = run(checks.map((c) => ({ ...c, status: "pass" as const, items: [] })));
    expect(fixed).toEqual({ status: "ran", findings: [] });
  });
});
