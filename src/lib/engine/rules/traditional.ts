/**
 * Rules for traditional search (T1 to T8). Thresholds are starting values
 * and are versioned with each rule.
 */
import { bandFor } from "../ctrCurve";
import { metric, type Period } from "../metric";
import type { Evidence, Finding } from "../model";
import {
  covers,
  inPeriod,
  pageTotals,
  totals,
  window28,
  yearEarlier,
  type Pair,
} from "../searchData";
import { addDays } from "../stats";
import { contentWords, coverage, jaccard, pathOf } from "../text";
import { NEEDS_GSC, findingId, ran, skip, type Rule, type RuleContext } from "./rule";
import type { CrossPageCheck } from "@/lib/types";

const gsc = (value: number | null, unit: string, period: Period, extra = {}) =>
  metric(value, unit, "measured", "search_console", period, extra);

function pairEvidence(p: Pair, period: Period): Evidence[] {
  return [
    { what: "Impressions", metric: gsc(p.impressions, "impressions", period) },
    { what: "Clicks", metric: gsc(p.clicks, "clicks", period) },
    { what: "Click rate", metric: gsc(p.ctr, "%", period) },
    { what: "Average position", metric: gsc(p.position, "position", period) },
  ];
}

export const T1: Rule = {
  id: "T1",
  version: 1,
  kind: "traditional",
  name: "Low click rate for the position",
  thresholds: { maxPosition: 10, minImpressions: 200, belowMedian: 0.4 },
  action: { type: "rewrite_title_description", effort: "small", severity: "high" },
  checkAfter: { days: 28, label: "28 days" },
  run(ctx) {
    if (!ctx.window || !ctx.curve) return skip(NEEDS_GSC);
    const t = this.thresholds;
    const usable = Object.values(ctx.curve).filter((b) => b.status === "ok");
    if (!usable.length) {
      const most = Math.max(...Object.values(ctx.curve).map((b) => b.pairs));
      return skip(
        `Your own click-rate curve needs at least 30 non-branded query and page pairs in a position band; the fullest band has ${most}.`,
      );
    }
    const findings: Finding[] = [];
    for (const p of ctx.pairs) {
      if (p.branded || p.position === null || p.ctr === null) continue;
      if (p.position > t.maxPosition || p.impressions < t.minImpressions) continue;
      const band = bandFor(p.position);
      const b = band ? ctx.curve[band] : null;
      if (!b || b.status !== "ok") continue;
      if (p.ctr > b.median * (1 - t.belowMedian)) continue;
      const gainHigh = p.impressions * (b.p75 - p.ctr);
      if (gainHigh <= 0) continue;
      const gainLow = Math.max(0, p.impressions * (b.p25 - p.ctr));
      const curveMetric = (v: number) =>
        gsc(v, "%", ctx.window!, { sampleSize: b.pairs });
      findings.push({
        id: findingId("T1", 1, p.page, p.query),
        ruleId: "T1",
        ruleVersion: 1,
        subject: { page: p.page, query: p.query },
        severity: "high",
        why: `This page sits at position ${p.position.toFixed(1)} for “${p.query}” but is clicked far less than your other pages at that position.`,
        evidence: [
          ...pairEvidence(p, ctx.window),
          { what: `Your median click rate at positions ${b.band}`, metric: curveMetric(b.median) },
          { what: `Your middle half at positions ${b.band}, low end`, metric: curveMetric(b.p25) },
          { what: `Your middle half at positions ${b.band}, high end`, metric: curveMetric(b.p75) },
        ],
        margins: [p.impressions / t.minImpressions, (1 - p.ctr / b.median) / t.belowMedian],
        usesEstimates: false,
        data: {
          impressions: p.impressions,
          ctr: p.ctr,
          position: p.position,
          band: b.band,
          median: b.median,
          gainLow,
          gainHigh,
        },
      });
    }
    return ran(findings);
  },
};

export const T2: Rule = {
  id: "T2",
  version: 1,
  kind: "traditional",
  name: "Close to page one",
  thresholds: { minPosition: 8, maxPosition: 20, minImpressions: 300 },
  action: { type: "strengthen_page", effort: "medium", severity: "medium" },
  checkAfter: { days: 56, label: "56 days" },
  run(ctx) {
    if (!ctx.window) return skip(NEEDS_GSC);
    const t = this.thresholds;
    return ran(
      ctx.pairs
        .filter(
          (p) =>
            !p.branded &&
            p.position !== null &&
            p.position >= t.minPosition &&
            p.position <= t.maxPosition &&
            p.impressions >= t.minImpressions,
        )
        .map((p) => ({
          id: findingId("T2", 1, p.page, p.query),
          ruleId: "T2",
          ruleVersion: 1,
          subject: { page: p.page, query: p.query },
          severity: "medium" as const,
          why: `This page is at position ${p.position!.toFixed(1)} for “${p.query}”, close to the first page of results.`,
          evidence: pairEvidence(p, ctx.window!),
          margins: [p.impressions / t.minImpressions],
          usesEstimates: false,
          data: { impressions: p.impressions, position: p.position },
        })),
    );
  },
};

interface QueryGroup {
  queries: string[];
  seed: string[];
  impressions: number;
}

/** Groups related queries: a query joins a group when it shares half its words. */
export function groupQueries(list: { query: string; impressions: number }[]): QueryGroup[] {
  const groups: QueryGroup[] = [];
  for (const q of [...list].sort((a, b) => b.impressions - a.impressions || a.query.localeCompare(b.query))) {
    const words = contentWords(q.query);
    const home = groups.find((g) => jaccard(words, g.seed) >= 0.5);
    if (home) {
      home.queries.push(q.query);
      home.impressions += q.impressions;
    } else groups.push({ queries: [q.query], seed: words, impressions: q.impressions });
  }
  return groups;
}

/** Words used by at least half of a group's queries. */
function mainWords(queries: string[]) {
  const count = new Map<string, number>();
  for (const q of queries) for (const w of new Set(contentWords(q))) count.set(w, (count.get(w) ?? 0) + 1);
  return [...count].filter(([, n]) => n >= queries.length / 2).map(([w]) => w);
}

export const T3: Rule = {
  id: "T3",
  version: 1,
  kind: "traditional",
  name: "Missing page",
  thresholds: { minImpressions: 100, worsePosition: 20 },
  action: { type: "create_page", effort: "large", severity: "medium" },
  checkAfter: { days: 90, label: "90 days" },
  run(ctx) {
    const t = this.thresholds;
    const relevantKeywords = ctx.data.keywords.filter((k) => k.relevant === true && !k.mappedPage);
    if (!ctx.window && !relevantKeywords.length)
      return skip(
        "Connect Search Console, or mark keywords as relevant, to run this rule.",
      );
    const findings: Finding[] = [];
    const groups: { words: string[]; finding: Finding | null; ranksWell: boolean }[] = [];
    if (ctx.window) {
      const byQuery = new Map<string, number>();
      for (const p of ctx.pairs)
        if (!p.branded) byQuery.set(p.query, (byQuery.get(p.query) ?? 0) + p.impressions);
      for (const g of groupQueries([...byQuery].map(([query, impressions]) => ({ query, impressions })))) {
        const words = mainWords(g.queries);
        const rows = ctx.data.queryDays.filter(
          (r) => !r.provisional && inPeriod(r.date, ctx.window!) && g.queries.includes(r.query),
        );
        const perPage = new Map<string, typeof rows>();
        for (const r of rows) perPage.set(r.page, [...(perPage.get(r.page) ?? []), r]);
        let best: { page: string; position: number } | null = null;
        for (const [page, list] of perPage) {
          const pos = totals(list).position;
          if (pos !== null && (!best || pos < best.position)) best = { page, position: pos };
        }
        if (g.impressions < t.minImpressions || !best) {
          groups.push({ words, finding: null, ranksWell: !!best && best.position <= t.worsePosition });
          continue;
        }
        const audit = ctx.data.pages.find((a) => pathOf(a.url) === pathOf(best!.page));
        const pageWords = audit
          ? contentWords(`${audit.pageSummary.title} ${audit.signals?.h1 ?? ""}`)
          : null;
        const offTopic = pageWords !== null && coverage(words, pageWords) === 0;
        const ranksBadly = best.position > t.worsePosition;
        if (!ranksBadly && !offTopic) {
          groups.push({ words, finding: null, ranksWell: true });
          continue;
        }
        const finding: Finding = {
          id: findingId("T3", 1, words.sort().join(" ")),
          ruleId: "T3",
          ruleVersion: 1,
          subject: { query: g.queries[0], page: best.page },
          severity: "medium",
          why: ranksBadly
            ? `Searches like “${g.queries[0]}” show your site, but the best page you have is at position ${best.position.toFixed(0)}.`
            : `Searches like “${g.queries[0]}” land on a page that is about something else.`,
          evidence: [
            { what: `Impressions for ${g.queries.length} related searches`, metric: gsc(g.impressions, "impressions", ctx.window) },
            { what: "Best position of any page", metric: gsc(best.position, "position", ctx.window) },
            { what: "Searches in the group", fact: g.queries.join(", "), source: "search_console", date: ctx.window.to },
          ],
          margins: [g.impressions / t.minImpressions],
          usesEstimates: false,
          data: { queries: g.queries, words, impressions: g.impressions, bestPage: best.page, bestPosition: best.position },
        };
        findings.push(finding);
        groups.push({ words, finding, ranksWell: false });
      }
    }
    for (const k of relevantKeywords) {
      const words = contentWords(k.keyword);
      const match = groups.find((g) => jaccard(words, g.words) >= 0.5);
      const volume = metric(k.avgMonthlySearches, "searches a month", "estimated", k.provider ?? "google_ads", {
        from: k.fetchedMonth + "-01",
        to: k.fetchedMonth + "-01",
      });
      if (match?.finding) {
        match.finding.evidence.push({ what: `Estimated search volume for “${k.keyword}”`, metric: volume });
        match.finding.data.adsVolume = k.avgMonthlySearches;
        continue;
      }
      if (match?.ranksWell) continue;
      findings.push({
        id: findingId("T3", 1, "ads", k.keyword),
        ruleId: "T3",
        ruleVersion: 1,
        subject: { query: k.keyword },
        severity: "medium",
        why: `You marked “${k.keyword}” as relevant, and no page on the site is meant to rank for it.`,
        evidence: [{ what: `Estimated search volume for “${k.keyword}”`, metric: volume }],
        margins: [1],
        usesEstimates: true,
        data: { queries: [k.keyword], words, adsVolume: k.avgMonthlySearches },
      });
    }
    return ran(findings);
  },
};

export const T4: Rule = {
  id: "T4",
  version: 1,
  kind: "traditional",
  name: "Two pages competing",
  thresholds: { minQueryImpressions: 100, minPageImpressions: 20, minSwapDays: 2 },
  action: { type: "merge_pages", effort: "medium", severity: "medium" },
  checkAfter: { days: 56, label: "56 days" },
  run(ctx) {
    if (!ctx.window) return skip(NEEDS_GSC);
    const t = this.thresholds;
    const findings: Finding[] = [];
    const byQuery = new Map<string, Pair[]>();
    for (const p of ctx.pairs) if (!p.branded) byQuery.set(p.query, [...(byQuery.get(p.query) ?? []), p]);
    for (const [query, list] of byQuery) {
      const total = list.reduce((s, p) => s + p.impressions, 0);
      const pages = list.filter((p) => p.impressions >= t.minPageImpressions);
      if (total < t.minQueryImpressions || pages.length < 2) continue;
      const days = new Map<string, Map<string, number>>();
      for (const r of ctx.data.queryDays) {
        if (r.query !== query || r.provisional || !inPeriod(r.date, ctx.window)) continue;
        if (!days.has(r.date)) days.set(r.date, new Map());
        days.get(r.date)!.set(r.page, r.position);
      }
      const [a, b] = pages.sort((x, y) => y.impressions - x.impressions);
      let aWins = 0;
      let bWins = 0;
      for (const day of days.values()) {
        const pa = day.get(a.page);
        const pb = day.get(b.page);
        if (pa === undefined || pb === undefined) continue;
        if (pa < pb) aWins += 1;
        else if (pb < pa) bWins += 1;
      }
      if (aWins < t.minSwapDays || bWins < t.minSwapDays) continue;
      findings.push({
        id: findingId("T4", 1, query),
        ruleId: "T4",
        ruleVersion: 1,
        subject: { query, page: a.page },
        severity: "medium",
        why: `Two of your pages take turns ranking for “${query}”, so neither ranks as well as one would.`,
        evidence: [
          { what: `Impressions, ${pathOf(a.page)}`, metric: gsc(a.impressions, "impressions", ctx.window) },
          { what: `Impressions, ${pathOf(b.page)}`, metric: gsc(b.impressions, "impressions", ctx.window) },
          { what: `Days ${pathOf(a.page)} ranked higher`, metric: gsc(aWins, "days", ctx.window) },
          { what: `Days ${pathOf(b.page)} ranked higher`, metric: gsc(bWins, "days", ctx.window) },
        ],
        margins: [total / t.minQueryImpressions, Math.min(aWins, bWins) / t.minSwapDays],
        usesEstimates: false,
        data: { pages: [a.page, b.page], impressions: total },
      });
    }
    return ran(findings);
  },
};

export const T5: Rule = {
  id: "T5",
  version: 1,
  kind: "traditional",
  name: "Decaying page",
  thresholds: { minDrop: 0.3, minBaseClicks: 100, steadyPosition: 1 },
  action: { type: "refresh_page", effort: "medium", severity: "medium" },
  checkAfter: { days: 56, label: "56 days" },
  run(ctx) {
    if (!ctx.window || !ctx.end) return skip(NEEDS_GSC);
    const t = this.thresholds;
    const prev = window28(ctx.end, 28);
    const year = yearEarlier(ctx.window);
    if (!covers(ctx.data.queryDays, year))
      return skip("Needs Search Console data from a year ago; Google keeps 16 months once the site is connected.");
    const now = pageTotals(ctx.data.queryDays, ctx.window);
    const before = pageTotals(ctx.data.queryDays, prev);
    const lastYear = pageTotals(ctx.data.queryDays, year);
    const findings: Finding[] = [];
    for (const [page, n] of now) {
      const p = before.get(page);
      const y = lastYear.get(page);
      if (!p || !y) continue;
      if (Math.min(p.clicks, y.clicks) < t.minBaseClicks) continue;
      const dropYear = 1 - n.clicks / y.clicks;
      const dropPrev = 1 - n.clicks / p.clicks;
      if (dropYear < t.minDrop || dropPrev < t.minDrop) continue;
      const steady =
        n.position !== null && y.position !== null && Math.abs(n.position - y.position) < t.steadyPosition;
      findings.push({
        id: findingId("T5", 1, page),
        ruleId: "T5",
        ruleVersion: 1,
        subject: { page },
        severity: "medium",
        why: steady
          ? "Clicks on this page fell while its position held steady, so the search results page itself probably changed (for example an AI Overview appeared)."
          : "Clicks on this page fell against both last year and last month as its position slipped.",
        evidence: [
          { what: "Clicks, last 28 days", metric: gsc(n.clicks, "clicks", ctx.window) },
          { what: "Clicks, same 28 days a year earlier", metric: gsc(y.clicks, "clicks", year) },
          { what: "Clicks, the 28 days before", metric: gsc(p.clicks, "clicks", prev) },
          { what: "Average position, last 28 days", metric: gsc(n.position, "position", ctx.window) },
          { what: "Average position, a year earlier", metric: gsc(y.position, "position", year) },
        ],
        margins: [Math.min(dropYear, dropPrev) / t.minDrop, Math.min(p.clicks, y.clicks) / t.minBaseClicks],
        usesEstimates: false,
        data: {
          clicksNow: n.clicks,
          clicksYearAgo: y.clicks,
          clicksPrev: p.clicks,
          lost: y.clicks - n.clicks,
          serpChange: steady,
        },
      });
    }
    return ran(findings);
  },
};

/** Audit issues that belong to other rules: AI checks (A rules) and real-visitor speed (T7). */
const OTHER_RULES = /^iss-(ai-|cwv$)/;

export const T6: Rule = {
  id: "T6",
  version: 2,
  kind: "traditional",
  name: "Technical problem",
  thresholds: {},
  action: { type: "fix_technical", effort: "small", severity: "medium" },
  checkAfter: { days: null, label: "next page check" },
  run(ctx) {
    if (!ctx.data.pages.length) return skip("Run a website check first.");
    const earning = ctx.window ? pageTotals(ctx.data.queryDays, ctx.window) : new Map();
    const impressionsOf = (url: string) =>
      [...earning].find(([page]) => pathOf(page) === pathOf(url))?.[1]?.impressions as number | undefined;
    // The same problem on several pages is one job: one finding per problem,
    // listing every page it was found on. A page that blocks indexing while
    // still earning impressions is urgent, so it stays a finding of its own.
    const groups = new Map<string, { issue: (typeof ctx.data.pages)[number]["issues"][number]; pages: typeof ctx.data.pages }>();
    const findings: Finding[] = [];
    for (const audit of ctx.data.pages) {
      const date = audit.crawledAt.slice(0, 10);
      for (const issue of audit.issues) {
        if (issue.status === "resolved" || OTHER_RULES.test(issue.id)) continue;
        const impressions = impressionsOf(audit.url);
        if (issue.id === "iss-indexability" && !!audit.signals?.noindex && (impressions ?? 0) > 0 && ctx.window) {
          findings.push({
            id: findingId("T6", 2, audit.url, issue.id),
            ruleId: "T6",
            ruleVersion: 2,
            subject: { page: audit.url },
            severity: "critical",
            why: "This page tells search engines not to list it, yet Search Console shows it is still earning impressions.",
            evidence: [
              { what: issue.title, fact: issue.evidence, source: "crawl", date },
              { what: "Impressions it is still earning", metric: gsc(impressions!, "impressions", ctx.window) },
            ],
            margins: [2],
            usesEstimates: false,
            data: { issueId: issue.id, fix: issue.fix, effort: issue.effort, category: issue.category, title: issue.title, pages: [audit.url] },
          });
          continue;
        }
        const group = groups.get(issue.id) ?? { issue, pages: [] };
        group.pages.push(audit);
        groups.set(issue.id, group);
      }
    }
    for (const [issueId, { issue, pages }] of groups) {
      const one = pages.length === 1;
      const lower = issue.title.charAt(0).toLowerCase() + issue.title.slice(1);
      findings.push({
        id: one ? findingId("T6", 2, pages[0].url, issueId) : findingId("T6", 2, "site", issueId),
        ruleId: "T6",
        ruleVersion: 2,
        subject: { page: pages[0].url },
        severity: issue.severity,
        why: one
          ? `The page check found a problem: ${lower}.`
          : `The website check found the same problem on ${pages.length} pages: ${lower}.`,
        evidence: pages.slice(0, 10).map((a) => ({
          what: one ? issue.title : `${pathOf(a.url) || "/"}: ${lower}`,
          fact: a.issues.find((i) => i.id === issueId)?.evidence ?? issue.evidence,
          source: "crawl" as const,
          date: a.crawledAt.slice(0, 10),
        })),
        margins: [2],
        usesEstimates: false,
        data: {
          issueId,
          fix: issue.fix,
          effort: issue.effort,
          category: issue.category,
          title: issue.title,
          pages: pages.map((a) => a.url),
        },
      });
    }
    return ran(findings);
  },
};

export const T7: Rule = {
  id: "T7",
  version: 1,
  kind: "traditional",
  name: "Slow for real visitors",
  thresholds: {},
  action: { type: "speed_fix", effort: "medium", severity: "high" },
  checkAfter: { days: 28, label: "next monthly Chrome UX Report update" },
  run(ctx) {
    const d = ctx.data;
    if (d.speedStatus === "not_configured")
      return skip("Add CRUX_API_KEY in Vercel to read Google’s real-visitor speed data.");
    if (!d.speed)
      return skip("Google doesn’t publish real-visitor speed data for this site yet; it needs more Chrome visitors.");
    const s = d.speed;
    const to = s.collectedTo ?? d.asOf;
    const period = { from: addDays(to, -27), to };
    const poor = (["lcp", "inp", "cls"] as const).filter((k) => s[k]?.rating === "poor");
    if (!poor.length) return ran([]);
    const names = { lcp: "Largest content shown (75th percentile)", inp: "Response to taps (75th percentile)", cls: "Layout shift (75th percentile)" };
    const evidence: Evidence[] = poor.map((k) => ({
      what: names[k],
      metric: metric(s[k]!.p75, k === "cls" ? "score" : "ms", "measured", "crux", period),
    }));
    const lab = d.lab.find((l) => pathOf(l.url) === pathOf(s.key)) ?? d.lab[0];
    if (lab?.opportunities.length)
      evidence.push({
        what: "Likely causes from a lab test",
        fact: lab.opportunities.slice(0, 3).join("; "),
        source: "pagespeed",
        date: lab.fetchedAt.slice(0, 10),
      });
    return ran([
      {
        id: findingId("T7", 1, s.key, poor.join()),
        ruleId: "T7",
        ruleVersion: 1,
        subject: { page: s.key },
        severity: "high",
        why: `Real Chrome visitors to ${s.scope === "page" ? "this page" : "the site"} get a poor experience on ${poor.length} of Google’s three speed measures.`,
        evidence,
        margins: [2],
        usesEstimates: false,
        data: { poor, scope: s.scope },
      },
    ]);
  },
};

/**
 * Lab speed when Google has no real-visitor data. A lab test runs one page on
 * a simulated mid-range phone, so it is labelled as a lab result and never
 * stands in for what visitors get. When real-visitor data exists, T7 judges
 * speed and this rule steps aside.
 */
export const T8: Rule = {
  id: "T8",
  version: 1,
  kind: "traditional",
  name: "Slow in a lab test (no real-visitor data yet)",
  // Lighthouse's own "poor" lines for a mobile lab run.
  thresholds: { lcpMs: 4000, tbtMs: 600, cls: 0.25 },
  action: { type: "speed_fix", effort: "medium", severity: "medium" },
  checkAfter: { days: null, label: "next analysis with a lab test" },
  run(ctx) {
    const d = ctx.data;
    if (d.speed) return skip("Google has real-visitor speed data for this site, so rule T7 judges its speed instead.");
    const lab = d.lab[0];
    if (!lab) {
      const src = d.sources.find((s) => s.source === "pagespeed");
      return skip(
        src?.status === "error" && src.reason
          ? `The lab speed test didn’t finish: ${src.reason}`
          : "Add PAGESPEED_API_KEY in Vercel to run a lab speed test on every analysis.",
      );
    }
    const t = this.thresholds;
    const date = lab.fetchedAt.slice(0, 10);
    const period = { from: date, to: date };
    const checks = [
      { key: "lcp", value: lab.lcpMs, limit: t.lcpMs, what: "Largest content shown (lab, simulated phone)", unit: "ms" },
      { key: "tbt", value: lab.tbtMs, limit: t.tbtMs, what: "Time the page is blocked (lab, simulated phone)", unit: "ms" },
      { key: "cls", value: lab.cls, limit: t.cls, what: "Layout shift (lab, simulated phone)", unit: "score" },
    ];
    const poor = checks.filter((c) => c.value !== null && c.value > c.limit);
    if (!poor.length) return ran([]);
    const evidence: Evidence[] = poor.map((c) => ({
      what: c.what,
      metric: metric(c.unit === "ms" ? Math.round(c.value!) : Math.round(c.value! * 100) / 100, c.unit, "measured", "pagespeed", period),
    }));
    if (lab.opportunities.length)
      evidence.push({
        what: "Likely causes from the lab test",
        fact: lab.opportunities.slice(0, 3).join("; "),
        source: "pagespeed",
        date,
      });
    return ran([
      {
        id: findingId("T8", 1, lab.url, poor.map((c) => c.key).join()),
        ruleId: "T8",
        ruleVersion: 1,
        subject: { page: lab.url },
        severity: "medium",
        why: `A lab test on a simulated mid-range phone found this page slow. ${
          d.speedStatus === "not_configured"
            ? "Real-visitor speed data isn’t switched on"
            : "Google has no real-visitor speed data for the site yet"
        }, so this shows how a slower phone sees it, not what your visitors measured.`,
        evidence,
        margins: poor.map((c) => c.value! / c.limit),
        usesEstimates: false,
        data: { poor: poor.map((c) => c.key), scope: "lab" },
      },
    ]);
  },
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The action's title for each check across pages. */
function crossPageTitle(id: CrossPageCheck["id"], n: number): string {
  switch (id) {
    case "xp-broken-links":
      return `Fix links to ${plural(n, "page that answers", "pages that answer")} with an error`;
    case "xp-redirect-links":
      return `Update links that go through ${plural(n, "redirect", "redirects")}`;
    case "xp-orphans":
      return `Link to ${plural(n, "page", "pages")} that no other page links to`;
    case "xp-dup-titles":
      return `Give ${n} pages a title of their own`;
    case "xp-dup-descriptions":
      return `Give ${n} pages a description of their own`;
    case "xp-dup-content":
      return `Merge or rewrite ${n} pages that have the same text`;
    case "xp-canonical-targets":
      return `Fix the canonical tag on ${plural(n, "page", "pages")}`;
    case "xp-hreflang":
      return `Fix hreflang tags on ${plural(n, "page", "pages")}`;
  }
}

/**
 * Problems found by comparing pages with each other in the latest whole-site
 * check (see src/lib/crawler/crossPage.ts): one finding per check that
 * failed, listing the pages involved. Only pages the crawl read are judged.
 */
export const T9: Rule = {
  id: "T9",
  version: 1,
  kind: "traditional",
  name: "Problem across pages",
  thresholds: {},
  action: { type: "fix_cross_page", effort: "small", severity: "medium" },
  checkAfter: { days: null, label: "next whole-site check" },
  run(ctx) {
    const checks = ctx.data.crossPage;
    if (!checks) return skip("Run the whole-site check again to compare pages with each other.");
    const date = (ctx.data.crossPageCheckedAt ?? ctx.data.asOf).slice(0, 10);
    const findings: Finding[] = checks
      .filter((c) => c.status === "fail" && c.items.length)
      .map((c) => {
        const pages = [...new Set(c.items.flatMap((i) => [i.url, ...i.related]))];
        return {
          id: findingId("T9", 1, c.id),
          ruleId: "T9",
          ruleVersion: 1,
          subject: { page: c.items[0].url },
          severity: c.severity,
          why: c.evidence,
          evidence: c.items.slice(0, 10).map((i) => ({
            what: pathOf(i.url) || "/",
            fact: i.related.length
              ? `${i.detail} Pages involved: ${i.related.slice(0, 5).map((u) => pathOf(u) || "/").join(", ")}${i.related.length > 5 ? ` and ${i.related.length - 5} more` : ""}.`
              : i.detail,
            source: "crawl" as const,
            date,
          })),
          margins: [2],
          usesEstimates: false,
          data: {
            issueId: c.id,
            title: crossPageTitle(c.id, c.count),
            fix: c.fix,
            effort: c.effort,
            category: "links",
            pages,
          },
        };
      });
    return ran(findings);
  },
};

export const TRADITIONAL_RULES = [T1, T2, T3, T4, T5, T6, T7, T8, T9];
