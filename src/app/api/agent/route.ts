import { reserve } from "@/lib/store/limits";
import { NextResponse } from "next/server";
import { z } from "zod";
import { generateWithGateway } from "@/lib/llm/gateway";
import { access } from "@/lib/store/workspace";
import { pagesFor } from "@/lib/engine/collect";
import { MODE_LABELS, modeBrief, modeOf } from "@/lib/agent/modes";

const AgentPromptSchema = z.object({
  message: z.string().min(1).max(2000),
});

export async function POST(request: Request) {
  // Asking the assistant changes nothing, so viewers may use it too.
  const row = await access(request, { write: false });
  if (row instanceof Response) return row;
  const body = await request.json().catch(() => null);
  const parsed = AgentPromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Message is required." },
      { status: 400 },
    );
  }

  const limited = await reserve(row.id, "assistant");
  if (limited) return limited;
  const state = row.state;
  const a = state.analysis;
  const pages = pagesFor(state);
  const openIssues = pages.flatMap((p) =>
    p.issues.filter((i) => i.status === "open").map((i) => `${i.title} (${p.url})`),
  );
  // Only what Seofonic measured or the user entered. Nothing here is a sample.
  const contextSnapshot = {
    domain: state.websiteDomain,
    // What Seofonic may do on its own. The server enforces it; this only lets
    // the assistant describe it truthfully.
    agentMode: modeBrief(state),
    business: state.businessProfile
      .filter((f) => f.status === "verified" && f.value.trim())
      .map((f) => `${f.label}: ${f.value}`),
    pagesChecked: pages.length,
    homePageHealth: state.latestAudit?.healthScore ?? null,
    openIssues: openIssues.slice(0, 15),
    analysisRanAt: a?.ranAt ?? null,
    topActions: (a?.actions ?? []).slice(0, 5).map((r) => ({
      action: r.title,
      why: r.why,
      confidence: r.confidence,
      fixBy: r.fixBy,
      page: r.page ?? null,
    })),
    dataSources: (a?.sources ?? []).map((s) => ({ source: s.source, status: s.status })),
    searchConsoleWindow: a?.window ?? null,
    topSearches: (a?.search?.queries ?? []).slice(0, 10).map((q) => ({
      query: q.query,
      clicks: q.clicks,
      impressions: q.impressions,
      position: q.position,
    })),
    keywords: state.keywords.slice(0, 10).map((k) => ({
      keyword: k.keyword,
      monthlySearches: k.avgMonthlySearches,
      opportunityScore: k.opportunityScore,
    })),
    articles: state.articles.slice(0, 10).map((x) => ({ title: x.title, state: x.state })),
  };

  const llmResult = await generateWithGateway({
    systemPrompt:
      "You are Seofonic’s SEO assistant for this business. Only cite figures, issues and actions present in the provided workspace snapshot. When a figure is missing or null, say it isn’t available and which source would provide it. Never invent search volumes, rankings, traffic or facts. You can't publish, approve, change or delete anything yourself: you only answer. When asked to do something, say which page in the workspace does it and whether the agent mode in the snapshot allows Seofonic to do it on its own or needs a person's approval. Never say an action was taken. Keep responses concise, structured, and actionable.",
    userPrompt: `Workspace snapshot:\n${JSON.stringify(contextSnapshot, null, 2)}\n\nUser request: ${parsed.data.message}`,
  });

  if (llmResult) {
    return NextResponse.json({
      provider: llmResult.provider,
      reply: llmResult.text,
    });
  }

  // No AI key: a plain summary built only from the saved workspace.
  const top = a?.actions[0];
  const reply = [
    `Workspace for ${state.websiteDomain}:`,
    pages.length
      ? `• Website check: ${pages.length} ${pages.length === 1 ? "page" : "pages"} read, ${openIssues.length} open ${openIssues.length === 1 ? "problem" : "problems"}.`
      : "• No website check yet.",
    a
      ? top
        ? `• First action: ${top.title} (${top.confidence} confidence, fix by ${top.fixBy}).`
        : "• The latest analysis found nothing to fix from the data it has."
      : "• No analysis yet. Open the Action list to run one.",
    a?.search
      ? `• Search Console: ${a.search.queries.length} searches measured${a.window ? ` from ${a.window.from} to ${a.window.to}` : ""}.`
      : "• Search Console figures aren’t available for this site yet.",
    `• Agent mode: ${MODE_LABELS[modeOf(state)]}. ${modeBrief(state).whatSeofonicMayDo}`,
    "",
    "The AI assistant is off because no AI key is set, so this summary comes straight from your workspace.",
  ].join("\n");

  return NextResponse.json({
    provider: "workspace summary",
    reply,
  });
}
