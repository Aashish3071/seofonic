import { NextResponse } from "next/server";
import { z } from "zod";
import { generateWithGateway } from "@/lib/llm/gateway";
import { access } from "@/lib/store/workspace";

const AgentPromptSchema = z.object({
  message: z.string().min(1).max(2000),
});

export async function POST(request: Request) {
  // Asking the assistant changes nothing, so viewers may use it too.
  const row = await access(request, { write: false });
  if (row instanceof Response) return row;
  const body = await request.json();
  const parsed = AgentPromptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Message is required." },
      { status: 400 },
    );
  }

  const state = row.state;
  const contextSnapshot = {
    domain: state.websiteDomain,
    agentMode: state.agentMode,
    auditScore: state.latestAudit.healthScore,
    openIssues: state.latestAudit.issues
      .filter((i) => i.status === "open")
      .map((i) => i.title),
    topKeywords: state.keywords.slice(0, 3).map((k) => ({
      keyword: k.keyword,
      opportunityScore: k.opportunityScore,
      searches: k.avgMonthlySearches,
    })),
    pendingApprovals: state.tasks
      .filter((t) => t.lifecycle === "awaiting_approval")
      .map((t) => t.title),
    recommendations: state.recommendations.map((r) => ({
      page: r.page,
      evidence: r.evidence,
      action: r.recommendedAction,
    })),
  };

  const llmResult = await generateWithGateway({
    systemPrompt: `You are Seofonic’s SEO assistant for this business. Only cite metrics and issues present in the provided tenant workspace snapshot. Never invent search volumes, rankings, or unverified facts. Respect the current mode (${state.agentMode}). Keep responses concise, structured, and actionable.`,
    userPrompt: `Workspace snapshot:\n${JSON.stringify(contextSnapshot, null, 2)}\n\nUser request: ${parsed.data.message}`,
  });

  if (llmResult) {
    return NextResponse.json({
      provider: llmResult.provider,
      reply: llmResult.text,
      mode: state.agentMode,
    });
  }

  // Deterministic grounded fallback when no external AI key is configured in .env.local
  const topKw = state.keywords[0];
  const openCount = state.latestAudit.issues.filter(
    (i) => i.status === "open",
  ).length;
  const pendingCount = state.tasks.filter(
    (t) => t.lifecycle === "awaiting_approval",
  ).length;

  const reply = [
    `Workspace for ${state.websiteDomain} (${state.agentMode} mode):`,
    `• Technical Health: ${state.latestAudit.healthScore}/100 across ${state.latestAudit.pagesCrawled} pages (${openCount} open issues).`,
    topKw
      ? `• Top Keyword Opportunity: "${topKw.keyword}" (Opportunity Score ${topKw.opportunityScore}/100, ${topKw.avgMonthlySearches ?? "unknown"} monthly searches).`
      : "• No keywords tracked yet.",
    `• Approval Queue: ${pendingCount} task(s) awaiting your review in Tasks.`,
    `• Top Optimization Trigger: ${state.recommendations[0]?.recommendedAction ?? "None active"} (${state.recommendations[0]?.evidence ?? "N/A"}).`,
    "",
    "The assistant is offline. This summary uses your saved project. Open Tasks to review outstanding approvals.",
  ].join("\n");

  return NextResponse.json({
    provider: "local-deterministic",
    reply,
    mode: state.agentMode,
  });
}
