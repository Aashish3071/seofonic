import { createHash } from "node:crypto";
import { reserve } from "@/lib/store/limits";
import { onWorkspaceSite, siteHost } from "@/lib/site";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auditUrl } from "@/lib/crawler/audit";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";

export const maxDuration = 30;
import { access, saveWorkspaceState } from "@/lib/store/workspace";

const AuditRequestSchema = z.object({
  url: z.string().min(3).max(2048),
  saveToWorkspace: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = AuditRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid website URL." },
        { status: 400 },
      );
    }

    const row = parsed.data.saveToWorkspace ? await access(request) : null;
    if (row instanceof Response) return row;
    const limited = await reserve(row?.id ?? publicScope(request), "audit");
    if (limited) return limited;
    const {
      page: fetched,
      report,
      extractedProfile,
    } = await auditUrl(parsed.data.url);

    if (row) {
      // A page from another website is checked but not saved: the workspace's
      // check, tasks and analysis stay about the workspace's own website.
      if (!onWorkspaceSite(row.hostname, fetched.finalUrl))
        return NextResponse.json({
          report,
          extractedProfile,
          saved: false,
          checkedHost: siteHost(fetched.finalUrl),
          workspaceHost: row.hostname,
        });
      const state = row.state;

      state.latestAudit = report;
      state.tasks = syncAuditTasks(state.tasks ?? [], report);

      const conflict = await saveWorkspaceState(row);
      if (conflict) return conflict;
      return NextResponse.json({
        report,
        extractedProfile,
        tasks: state.tasks,
        saved: true,
      });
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

function publicScope(request: Request) {
  const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for") : null;
  return "public:" + createHash("sha256").update(ip ?? "shared").digest("hex");
}
