/**
 * Rules for AI search (A1 to A7). Google's AI Overview data is measured by
 * Google; every other engine is sampled by Seofonic and labelled so.
 */
import { answerPeriod } from "../aiRates";
import { metric, type Metric, type Period } from "../metric";
import { wilson } from "../stats";
import type { AiAnswer, Evidence, Finding } from "../model";
import { inPeriod, pageTotals, window28 } from "../searchData";
import { contentWords, coverage, hostOf, sameSite } from "../text";
import { findingId, ran, skip, type Rule } from "./rule";

const RUN_AUDIT = "Run a website check first (older checks lack the AI details).";

function sampled(k: number, n: number, period: Period): Metric {
  return metric(k / n, "%", "sampled", "ai_sampling", period, {
    sampleSize: n,
    range: wilson(k, n),
  });
}

export const A1: Rule = {
  id: "A1",
  version: 1,
  kind: "ai",
  name: "AI search crawlers blocked",
  thresholds: {},
  action: { type: "allow_ai_crawlers", effort: "small", severity: "critical" },
  checkAfter: { days: null, label: "next page check" },
  run(ctx) {
    const audit = ctx.data.pages.find((a) => a.signals?.robotsChecked);
    if (!audit) return skip(RUN_AUDIT);
    const blocked = audit.signals!.blockedSearchCrawlers;
    if (!blocked.length) return ran([]);
    return ran([
      {
        id: findingId("A1", 1, hostOf(audit.url)),
        ruleId: "A1",
        ruleVersion: 1,
        subject: { url: new URL(audit.url).origin + "/robots.txt" },
        severity: "critical",
        why: `robots.txt stops ${blocked.join(" and ")} from reading the site, so those AI search tools can’t read or cite any page.`,
        evidence: [
          {
            what: "Blocked AI search crawlers",
            fact: blocked.join(", "),
            source: "crawl",
            date: audit.crawledAt.slice(0, 10),
          },
          ...(audit.signals!.blockedTrainingCrawlers.length
            ? [
                {
                  what: "Blocked training-only crawlers (your choice, not scored)",
                  fact: audit.signals!.blockedTrainingCrawlers.join(", "),
                  source: "crawl" as const,
                  date: audit.crawledAt.slice(0, 10),
                },
              ]
            : []),
        ],
        margins: [2],
        usesEstimates: false,
        data: { blocked },
      },
    ]);
  },
};

export const A2: Rule = {
  id: "A2",
  version: 1,
  kind: "ai",
  name: "Not readable without JavaScript",
  thresholds: { minWords: 80 },
  action: { type: "server_render", effort: "large", severity: "high" },
  checkAfter: { days: null, label: "next page check" },
  run(ctx) {
    const audits = ctx.data.pages.filter((a) => a.signals);
    if (!audits.length) return skip(RUN_AUDIT);
    return ran(
      audits
        .filter((a) => !a.signals!.readableWithoutJs)
        .map((a) => ({
          id: findingId("A2", 1, a.url),
          ruleId: "A2",
          ruleVersion: 1,
          subject: { page: a.url },
          severity: "high" as const,
          why: "Most AI crawlers read the page before JavaScript runs, and at that point this page has too little to read.",
          evidence: [
            {
              what: "Words readable before JavaScript",
              metric: metric(a.signals!.readableWords, "words", "measured", "crawl", {
                from: a.crawledAt.slice(0, 10),
                to: a.crawledAt.slice(0, 10),
              }),
            },
          ],
          margins: [2],
          usesEstimates: false,
          data: {},
        })),
    );
  },
};

export const A3: Rule = {
  id: "A3",
  version: 1,
  kind: "ai",
  name: "Weak entity information",
  thresholds: {},
  action: { type: "add_entity_schema", effort: "medium", severity: "medium" },
  checkAfter: { days: null, label: "next page check" },
  run(ctx) {
    const audits = ctx.data.pages.filter((a) => a.signals);
    if (!audits.length) return skip(RUN_AUDIT);
    const withEntity = audits.find((a) => a.signals!.entityType);
    const withSameAs = audits.find((a) => a.signals!.entityHasSameAs);
    if (withSameAs) return ran([]);
    const audit = withEntity ?? audits[0];
    const date = audit.crawledAt.slice(0, 10);
    return ran([
      {
        id: findingId("A3", 1, hostOf(audit.url), withEntity ? "sameas" : "entity"),
        ruleId: "A3",
        ruleVersion: 1,
        subject: { page: audit.url },
        severity: withEntity ? "low" : "medium",
        why: withEntity
          ? `The site describes itself as ${withEntity.signals!.entityType} but doesn’t link to its official profiles, so AI tools can’t confirm it is the same business.`
          : "AI tools and Google can’t confirm the business’s name, address and hours from the site, because no page describes the business in structured data.",
        evidence: [
          {
            what: `Structured data types found on ${audits.length} checked page${audits.length > 1 ? "s" : ""}`,
            fact: [...new Set(audits.flatMap((a) => a.signals!.schemaTypes))].join(", ") || "none",
            source: "crawl",
            date,
          },
          {
            what: "Name, address and phone compared with your profiles",
            fact: "Not checked yet: Seofonic doesn’t read your Google Business Profile or directory listings.",
            source: "crawl",
            date,
          },
        ],
        margins: [2],
        usesEstimates: false,
        data: { hasEntity: !!withEntity },
      },
    ]);
  },
};

/** Minimum answers for one prompt before A4 may judge it. */
const A4_MIN_ANSWERS = 6;

function okAnswers(answers: AiAnswer[], ids: Set<string>) {
  return answers.filter((a) => a.ok && ids.has(a.promptId));
}

export const A4: Rule = {
  id: "A4",
  version: 1,
  kind: "ai",
  name: "Question with no answer on the site",
  thresholds: { minCompetitorShare: 0.3, minAnswers: A4_MIN_ANSWERS, headingMatch: 0.5 },
  action: { type: "answer_question", effort: "medium", severity: "medium" },
  checkAfter: { days: 28, label: "4 weekly AI samples" },
  run(ctx) {
    const prompts = ctx.data.prompts.filter((p) => p.approved);
    if (!prompts.length) return skip("Approve a set of questions to sample in AI answers.");
    if (!ctx.data.answers.some((a) => a.ok)) return skip("No AI answers sampled yet.");
    const t = this.thresholds;
    const headings = ctx.data.pages.flatMap((a) =>
      (a.signals?.headings ?? []).map((h) => ({ page: a.url, heading: h, words: contentWords(h) })),
    );
    const findings: Finding[] = [];
    for (const p of prompts) {
      const ok = okAnswers(ctx.data.answers, new Set([p.id]));
      if (ok.length < t.minAnswers) continue;
      const competitor = ok.filter((a) => a.competitorsCited.length).length;
      const site = ok.filter((a) => a.siteCited).length;
      if (site > 0 || competitor / ok.length < t.minCompetitorShare) continue;
      const words = contentWords(p.text);
      const best = headings
        .map((h) => ({ ...h, score: coverage(words, h.words) }))
        .sort((a, b) => b.score - a.score)[0];
      if (best && best.score >= t.headingMatch) continue;
      const period = answerPeriod(ok)!;
      findings.push({
        id: findingId("A4", 1, p.id),
        ruleId: "A4",
        ruleVersion: 1,
        subject: { promptId: p.id, query: p.text },
        severity: "medium",
        why: `AI answers to “${p.text}” cite competitors and never your site, and no page on your site has a heading that answers it.`,
        evidence: [
          { what: "Answers citing a competitor", metric: sampled(competitor, ok.length, period) },
          { what: "Answers citing your site", metric: sampled(site, ok.length, period) },
          {
            what: "Closest heading on your site",
            fact: best ? `“${best.heading}” (${Math.round(best.score * 100)}% of the question’s words)` : "No headings read yet",
            source: "crawl",
            date: ctx.data.asOf,
          },
        ],
        margins: [competitor / ok.length / t.minCompetitorShare, ok.length / t.minAnswers],
        usesEstimates: true,
        data: { prompt: p.text, answers: ok.length, closestHeading: best?.heading ?? null },
      });
    }
    return ran(findings);
  },
};

const normalUrl = (u: string) => {
  try {
    const x = new URL(u);
    return (x.hostname.replace(/^www\./, "") + x.pathname).replace(/\/+$/, "").toLowerCase();
  } catch {
    return u;
  }
};

export const A5: Rule = {
  id: "A5",
  version: 1,
  kind: "ai",
  name: "A source the AI keeps citing",
  thresholds: { minShare: 0.3, minAnswers: 30 },
  action: { type: "get_listed", effort: "small", severity: "low" },
  checkAfter: { days: 28, label: "4 weekly AI samples" },
  run(ctx) {
    const prompts = ctx.data.prompts.filter((p) => p.approved);
    if (!prompts.length) return skip("Approve a set of questions to sample in AI answers.");
    const t = this.thresholds;
    const site = ctx.data.site;
    const own = [site.domain, ...site.competitors.map((c) => c.domain ?? "")].filter(Boolean);
    const findings: Finding[] = [];
    const topics = [...new Set(prompts.map((p) => p.topic))];
    let largest = 0;
    for (const topic of topics) {
      const ids = new Set(prompts.filter((p) => p.topic === topic).map((p) => p.id));
      const ok = okAnswers(ctx.data.answers, ids);
      largest = Math.max(largest, ok.length);
      if (ok.length < t.minAnswers) continue;
      const counts = new Map<string, { url: string; n: number }>();
      for (const a of ok)
        for (const u of new Set(a.citedUrls.filter((u) => !own.some((d) => sameSite(u, d))).map(normalUrl))) {
          const original = a.citedUrls.find((x) => normalUrl(x) === u)!;
          counts.set(u, { url: counts.get(u)?.url ?? original, n: (counts.get(u)?.n ?? 0) + 1 });
        }
      const period = answerPeriod(ok)!;
      for (const { url, n } of counts.values()) {
        if (n / ok.length < t.minShare) continue;
        const listing = ctx.data.listings.find((l) => normalUrl(l.url) === normalUrl(url));
        if (listing?.listsSite) continue;
        findings.push({
          id: findingId("A5", 1, topic, normalUrl(url)),
          ruleId: "A5",
          ruleVersion: 1,
          subject: { topic, url },
          severity: "low",
          why: `AI answers on ${topic} keep citing a page on ${hostOf(url)}, and your business isn’t on it.`,
          evidence: [
            { what: `Answers on ${topic} citing it`, metric: sampled(n, ok.length, period) },
            listing
              ? { what: "Whether the page lists you", fact: "Checked: your business isn’t on it", source: "crawl", date: listing.checkedAt.slice(0, 10) }
              : { what: "Whether the page lists you", fact: "Not checked yet; open the page to confirm", source: "crawl", date: ctx.data.asOf },
          ],
          margins: [n / ok.length / t.minShare],
          usesEstimates: true,
          data: { url, topic, cited: n, answers: ok.length, checked: !!listing },
        });
      }
    }
    if (!findings.length && largest < t.minAnswers)
      return skip(`Needs ${t.minAnswers} successful AI answers on one topic, has ${largest}.`);
    return ran(findings);
  },
};

export const A6: Rule = {
  id: "A6",
  version: 1,
  kind: "ai",
  name: "Lost clicks to AI Overviews",
  thresholds: { minAiImpressions: 100, minAiRise: 0.5, minCtrFall: 0.2, steadyPosition: 1 },
  action: { type: "title_test", effort: "small", severity: "low" },
  checkAfter: { days: 56, label: "56 days" },
  run(ctx) {
    if (!ctx.window || !ctx.end) return skip("Connect Search Console to run this rule.");
    if (!ctx.data.aiReport.length) return skip("Google has no AI Overview data for this site yet.");
    const t = this.thresholds;
    const prev = window28(ctx.end, 28);
    const sum = (p: Period) => {
      const m = new Map<string, number>();
      for (const r of ctx.data.aiReport) if (inPeriod(r.date, p)) m.set(r.page, (m.get(r.page) ?? 0) + r.impressions);
      return m;
    };
    const aiNow = sum(ctx.window);
    const aiBefore = sum(prev);
    const now = pageTotals(ctx.data.queryDays, ctx.window);
    const before = pageTotals(ctx.data.queryDays, prev);
    const findings: Finding[] = [];
    for (const [page, ai] of aiNow) {
      const aiPrev = aiBefore.get(page) ?? 0;
      const n = now.get(page);
      const b = before.get(page);
      if (ai < t.minAiImpressions || !n || !b || n.ctr === null || b.ctr === null || !b.ctr) continue;
      if (aiPrev && ai / aiPrev - 1 < t.minAiRise) continue;
      if (1 - n.ctr / b.ctr < t.minCtrFall) continue;
      if (n.position === null || b.position === null || Math.abs(n.position - b.position) >= t.steadyPosition) continue;
      findings.push({
        id: findingId("A6", 1, page),
        ruleId: "A6",
        ruleVersion: 1,
        subject: { page },
        severity: "low",
        why: "Google shows this page in more AI Overviews while its ordinary click rate fell at a steady position.",
        evidence: [
          { what: "AI Overview impressions, last 28 days", metric: metric(ai, "impressions", "measured", "search_console_ai", ctx.window) },
          { what: "AI Overview impressions, 28 days before", metric: metric(aiPrev, "impressions", "measured", "search_console_ai", prev) },
          { what: "Click rate, last 28 days", metric: metric(n.ctr, "%", "measured", "search_console", ctx.window) },
          { what: "Click rate, 28 days before", metric: metric(b.ctr, "%", "measured", "search_console", prev) },
        ],
        margins: [ai / t.minAiImpressions],
        usesEstimates: false,
        data: {},
      });
    }
    return ran(findings);
  },
};

export const A7: Rule = {
  id: "A7",
  version: 1,
  kind: "ai",
  name: "No llms.txt",
  thresholds: {},
  action: { type: "add_llms_txt", effort: "small", severity: "low" },
  checkAfter: { days: null, label: "next page check" },
  run(ctx) {
    const audit = ctx.data.pages.find((a) => a.signals && a.signals.llmsTxt !== "unknown");
    if (!audit) return skip(RUN_AUDIT);
    if (audit.signals!.llmsTxt !== "fail") return ran([]);
    return ran([
      {
        id: findingId("A7", 1, hostOf(audit.url)),
        ruleId: "A7",
        ruleVersion: 1,
        subject: { url: new URL(audit.url).origin + "/llms.txt" },
        severity: "low",
        why: "The site has no llms.txt. No major AI company has confirmed it reads one, so this is low priority.",
        evidence: [{ what: "llms.txt", fact: "Missing, or an HTML page at that address", source: "crawl", date: audit.crawledAt.slice(0, 10) }],
        margins: [2],
        usesEstimates: false,
        data: {},
      },
    ]);
  },
};

export const AI_RULES = [A1, A2, A3, A4, A5, A6, A7];
