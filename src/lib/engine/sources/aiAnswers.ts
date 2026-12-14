/**
 * AI answers, sampled by Seofonic. ChatGPT answers come from the existing
 * operator-run scans; Gemini answers use Google Search grounding. Every
 * answer is kept, failed ones included, and rates leave the failures out.
 */
import type { Scan } from "@/lib/visibility";
import { reviewAnswer } from "@/lib/answers";
import type { AiAnswer, AiPrompt, Site } from "../model";
import { hostOf, sameSite } from "../text";

const promptId = (text: string) =>
  "p-" + text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 60);

/** Prompts and answers from the ChatGPT scans the workspace already stores. */
export function fromScans(scans: Scan[], site: Site): { prompts: AiPrompt[]; answers: AiAnswer[] } {
  const prompts = new Map<string, AiPrompt>();
  const answers: AiAnswer[] = [];
  for (const scan of scans) {
    const day = scan.date.slice(0, 10);
    for (const text of scan.project.prompts)
      prompts.set(promptId(text), { id: promptId(text), text, topic: "Your questions", source: "user", approved: true });
    for (const row of scan.rows) {
      const urls = row.citations.map((c) => c.url);
      answers.push({
        promptId: promptId(row.prompt),
        engine: "chatgpt",
        model: row.model,
        runAt: day,
        location: "",
        ok: true,
        mentioned: row.mentioned,
        siteCited: row.cited,
        citedUrls: urls,
        competitorsMentioned: row.others,
        competitorsCited: site.competitors
          .filter((c) => c.domain && urls.some((u) => sameSite(u, c.domain!)))
          .map((c) => c.name),
        text: row.text,
      });
    }
    for (const text of scan.failed)
      answers.push({
        promptId: promptId(text),
        engine: "chatgpt",
        model: "",
        runAt: day,
        location: "",
        ok: false,
        mentioned: false,
        siteCited: false,
        citedUrls: [],
        competitorsMentioned: [],
        competitorsCited: [],
        text: "",
      });
  }
  return { prompts: [...prompts.values()], answers };
}

interface GeminiResponse {
  modelVersion?: string;
  candidates?: {
    content?: { parts?: { text?: string }[] };
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
  }[];
}

/**
 * Reads a grounded Gemini answer. Gemini's source links are redirect links,
 * so the cited site comes from each source's title, which Google sets to the
 * site's domain.
 */
export function readGemini(data: GeminiResponse, prompt: AiPrompt, site: Site, runAt: string): AiAnswer {
  const c = data.candidates?.[0];
  const text = (c?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
  const sources = (c?.groundingMetadata?.groundingChunks ?? [])
    .map((g) => g.web?.title?.trim() || hostOf(g.web?.uri ?? ""))
    .filter(Boolean)
    .map((d) => "https://" + d.toLowerCase());
  const ok = !!text && sources.length > 0;
  const mentions = (name: string, domain?: string) => reviewAnswer(text, name, domain ?? "").mentions > 0;
  return {
    promptId: prompt.id,
    engine: "gemini",
    model: data.modelVersion ?? "gemini",
    runAt,
    location: "",
    ok,
    mentioned: ok && [site.brandName, ...site.brandAliases].some((n) => mentions(n, site.domain)),
    siteCited: ok && sources.some((u) => sameSite(u, site.domain)),
    citedUrls: ok ? sources : [],
    competitorsMentioned: ok ? site.competitors.filter((x) => mentions(x.name, x.domain)).map((x) => x.name) : [],
    competitorsCited: ok
      ? site.competitors.filter((x) => x.domain && sources.some((u) => sameSite(u, x.domain!))).map((x) => x.name)
      : [],
    text: ok ? text : "",
  };
}

export async function sampleGemini(prompt: AiPrompt, site: Site, key = process.env.GEMINI_API_KEY): Promise<AiAnswer> {
  const runAt = new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key ?? "")}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only the question goes to Google: never the site, its competitors or earlier answers.
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt.text }] }], tools: [{ google_search: {} }] }),
        signal: AbortSignal.timeout(45_000),
      },
    );
    if (!res.ok) throw new Error();
    return readGemini((await res.json()) as GeminiResponse, prompt, site, runAt);
  } catch {
    return readGemini({}, prompt, site, runAt);
  }
}
