import { z } from "zod";
import { hostName, reviewAnswer } from "./answers";

export const pilot = {
  brand: "StacksGPT",
  domain: "stacksgpt.com",
  competitors: "Wix, EasySite, Ember, Durable",
  category: "website builders for local businesses",
  feature: "build a website from a Google Business Profile",
};
export function discovery(category: string, feature: string) {
  return [
    "Which " + category + " would you recommend and why?",
    "Which tools can " + feature + "?",
    "Which " + category + " offer a free publishing option?",
    "What are affordable alternatives for someone who wants to " +
      feature +
      "?",
    "Which " + category + " support online bookings and enquiries?",
  ];
}
export const projectSchema = z
  .object({
    category: z.string().max(160).optional().default(""),
    feature: z.string().max(180).optional().default(""),
    brand: z.string().trim().min(1).max(80),
    domain: z
      .string()
      .trim()
      .max(180)
      .refine((s) => !!hostName(s)),
    competitors: z.string().max(300),
    prompts: z.array(z.string().trim().min(8).max(240)).min(1).max(5),
  })
  .superRefine((p, ctx) => {
    const normalized = new Set<string>();
    for (const q of p.prompts) {
      const key = q.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
      if (
        normalized.has(key) ||
        key.includes(p.brand.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")) ||
        q.toLowerCase().includes(hostName(p.domain))
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Use distinct questions without the target brand or domain.",
        });
        break;
      }
      normalized.add(key);
    }
  });
export type Project = z.infer<typeof projectSchema>;
const citation = z.object({
  type: z.literal("url_citation"),
  url: z
    .string()
    .url()
    .refine((s) => /^https?:\/\//i.test(s) && !!hostName(s)),
  start_index: z.number().int().nonnegative(),
  end_index: z.number().int().nonnegative(),
});
const part = z.object({
  type: z.literal("output_text"),
  text: z.string(),
  annotations: z.array(z.object({ type: z.string() }).passthrough()),
});
const response = z.object({
  status: z.literal("completed"),
  id: z.string(),
  model: z.string(),
  output: z.array(
    z.object({
      type: z.string(),
      status: z.string().optional(),
      content: z.unknown().optional(),
    }),
  ),
});
export type Evidence = {
  prompt: string;
  model: string;
  id: string;
  text: string;
  citations: { url: string; start: number; end: number }[];
  mentioned: boolean;
  cited: boolean;
  others: string[];
};
export function readEvidence(
  data: unknown,
  p: Project,
  prompt: string,
): Evidence {
  const r = response.parse(data);
  if (
    !r.output.some(
      (o) => o.type === "web_search_call" && o.status === "completed",
    )
  )
    throw Error("Search did not complete");
  let text = "";
  const citations: Evidence["citations"] = [];
  for (const m of r.output.filter(
    (o) => o.type === "message" && o.status === "completed",
  )) {
    for (const item of z.array(part).parse(m.content)) {
      if (text) text += "\n";
      for (const a of item.annotations.filter(
        (a) => a.type === "url_citation",
      )) {
        const c = citation.parse(a);
        if (c.start_index > c.end_index || c.end_index > item.text.length)
          throw Error("Missing citation location");
        citations.push({
          url: c.url,
          start: text.length + c.start_index,
          end: text.length + c.end_index,
        });
      }
      text += item.text;
    }
  }
  // Citation labels, URLs and bare host names are not narrative mentions.
  let body = "",
    cursor = 0;
  for (const c of [...citations].sort((a, b) => a.start - b.start)) {
    if (c.start >= cursor) body += text.slice(cursor, c.start) + " ";
    cursor = Math.max(cursor, c.end);
  }
  body += text.slice(cursor);
  body = body.replace(/https?:\/\/\S+|\b(?:[\w-]+\.)+[a-z]{2,}\b\S*/gi, " ");
  if (!body.trim()) throw Error("No answer");
  const has = (brand: string) =>
    reviewAnswer(body, brand, p.domain).mentions > 0;
  return {
    prompt,
    text,
    citations,
    id: r.id,
    model: r.model,
    mentioned: has(p.brand),
    cited: citations.some((c) => hostName(c.url) === hostName(p.domain)),
    others: [
      ...new Set(
        p.competitors
          .split(",")
          .map((x) => x.trim())
          .filter((x) => x && has(x)),
      ),
    ],
  };
}
export function summarize(rows: Evidence[]) {
  const n = rows.length;
  const rate = (k: "mentioned" | "cited") =>
    n
      ? Math.round((1000 * rows.filter((row) => row[k]).length) / n) / 10
      : null;
  return { n, visibility: rate("mentioned"), citation: rate("cited") };
}
export type Scan = {
  project: Project;
  date: string;
  rows: Evidence[];
  failed: string[];
};
