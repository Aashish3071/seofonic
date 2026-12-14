import { siteHost } from "@/lib/site";
import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeHtmlForAudit, safeFetchHtml } from "@/lib/crawler/audit";
import { fetchFieldData } from "@/lib/crawler/fieldData";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";

export const maxDuration = 30;
import { access, saveWorkspaceState } from "@/lib/store/workspace";

const AuditRequestSchema = z.object({
  url: z.string().min(3).max(2048),
  saveToWorkspace: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AuditRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid website URL." },
        { status: 400 },
      );
    }

    const row = parsed.data.saveToWorkspace ? await access(request) : null;
    if (row instanceof Response) return row;
    const fetched = await safeFetchHtml(parsed.data.url);
    const fieldData = await fetchFieldData(fetched.finalUrl);
    const { report, extractedProfile } = analyzeHtmlForAudit({
      url: fetched.finalUrl,
      html: fetched.html,
      statusCode: fetched.statusCode,
      loadTimeMs: fetched.loadTimeMs,
      fieldData,
    });

    if (row) {
      if (siteHost(fetched.finalUrl) !== row.hostname)
        return NextResponse.json(
          { error: "Use a page from your registered website." },
          { status: 400 },
        );
      const state = row.state;

      state.latestAudit = report;
      state.tasks = syncAuditTasks(state.tasks ?? [], report);

      const conflict = await saveWorkspaceState(row);
      if (conflict) return conflict;
      return NextResponse.json({ report, extractedProfile, tasks: state.tasks });
    }

    return NextResponse.json({ report, extractedProfile });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to crawl and audit the target URL.";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
