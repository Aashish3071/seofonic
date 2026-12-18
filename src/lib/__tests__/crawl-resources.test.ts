import { describe, expect, it } from "vitest";
import { deepCrawl, type Checkpoint, type DeepCrawlOptions } from "../crawler/deep";
import { MemoryPressure, readLimited, slots } from "../crawler/resources";

describe("crawl resource controls", () => {
  it("cancels an oversized streaming body and handles split UTF-8 safely", async () => {
    let cancelled = false;
    const body = new ReadableStream({ pull(c) { c.enqueue(new Uint8Array(12)); }, cancel() { cancelled = true; } });
    await expect(readLimited(new Response(body), 13)).rejects.toThrow("limit");
    expect(cancelled).toBe(true);
    expect(await readLimited(new Response("abcde"), 3, true)).toBe("abc");
    const split = new ReadableStream({ start(c) {
      c.enqueue(new Uint8Array([0xc3])); c.enqueue(new Uint8Array([0xa9])); c.close();
    } });
    expect(await readLimited(new Response(split), 2)).toBe("é");
  });
  it("slows down under pressure and stops before exhausting memory", async () => {
    expect(await Promise.all([0.2, 0.6, 0.8].map(v => slots(() => v)))).toEqual([4, 2, 1]);
    await expect(slots(() => 0.91, true)).rejects.toBeInstanceOf(MemoryPressure);
  });
  it("keeps overlapping 100-page sites separate and resumes a saved batch without HTML", async () => {
    const counts = new Map<string, number>();
    let active = 0, peak = 0;
    const opts: DeepCrawlOptions = {
      render: false,
      fetchers: {
        fetchText: async () => null,
        fieldData: async () => ({ status: "not_configured" }),
        fetchHtml: async (url) => {
          counts.set(url, (counts.get(url) ?? 0) + 1);
          peak = Math.max(peak, ++active);
          await new Promise(resolve => setTimeout(resolve, 2));
          active--;
          const links = url.endsWith("/") ? Array.from({length: 105}, (_, i) => `<a href="/p${i}">link</a>`).join("") : "";
          const html = `<h1>${new URL(url).hostname}</h1><p>${"word ".repeat(120)}</p>${links}<!-- RAW_MARKER -->`;
          return { finalUrl: url, statusCode: 200, robotsHeader: "", loadTimeMs: 2, html };
        },
      },
    };
    const a = "https://one.example/", b = "https://two.example/";
    let saved: Checkpoint | undefined;
    const [first, second] = await Promise.all([
      deepCrawl(a, { ...opts, checkpoint: async data => {
        saved = structuredClone(data);
        throw new MemoryPressure("interrupted");
      }}).catch(error => error),
      deepCrawl(b, opts),
    ]);
    expect(first).toBeInstanceOf(MemoryPressure);
    expect(saved?.read.length).toBe(25);
    expect(JSON.stringify(saved)).not.toContain("RAW_MARKER");
    expect(peak).toBeGreaterThan(4);
    const resumed = await deepCrawl(a, { ...opts, resume: saved });
    for (const [site, report] of [[a, resumed], [b, second]] as const) {
      expect(report.pages).toHaveLength(100);
      expect(new Set(report.pages.map(p => p.url)).size).toBe(100);
      expect(report.pages.every(p => p.url.startsWith(site))).toBe(true);
      expect(counts.get(site + "p0")).toBe(1);
    }
  }, 30000);
});

it("recognises a short HTML contact page without starting a browser", async () => {
  const { analyzeHtmlForAudit } = await import("../crawler/audit");
  const { report } = analyzeHtmlForAudit({ url: "https://one.example/contact", statusCode: 200, loadTimeMs: 1,
    html: "<main><h1>Contact us</h1><p>For help with an order please call us on weekdays between nine in the morning and five in the evening.</p></main>" });
  expect(report.signals?.readableWithoutJs).toBe(true);
});

it("includes Chromium grandchildren but excludes other customers and the worker itself", async () => {
  const { descendantBytes } = await import("../../trigger/workerMemory");
  const table = "10 1 300\n12 11 60\n11 10 150\n13 10 40\n20 1 400\n21 20 90\n";
  expect(descendantBytes(table, 10)).toBe(250 * 1024);
  expect(descendantBytes(table, 20)).toBe(90 * 1024);
  expect(descendantBytes(table, 11)).toBe(60 * 1024);
});
