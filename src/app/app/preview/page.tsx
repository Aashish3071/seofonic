import "@fontsource-variable/inter";
import "@fontsource-variable/inter-tight";
import "@/components/site/styles/tokens.css";
import "../workspace.css";
import { notFound } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { analyzeHtmlForAudit } from "@/lib/crawler/audit";
import { syncAuditTasks } from "@/lib/tasks/fromAudit";
import type { WorkspaceState } from "@/lib/types";
import { AS_OF, bakery } from "@/lib/engine/__fixtures__/bakery";
import { analyse } from "@/lib/engine/run";

export const metadata = {
  title: "Workspace design preview | Seofonic",
  robots: { index: false, follow: false },
};

/**
 * Design preview of the workspace with made-up sample data, so the look can
 * be reviewed on preview deployments without an account. Never served in
 * production. Nothing here is saved.
 */
export default async function WorkspacePreview({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { view } = await searchParams;
  const url = "https://www.example-plumbing.test/";
  const { report, extractedProfile } = analyzeHtmlForAudit({
    url,
    statusCode: 200,
    loadTimeMs: 640,
    html: `<!doctype html><html lang="en-GB"><head>
      <title>Plumbing</title>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <link rel="canonical" href="${url}" />
      </head><body><h1>Emergency plumbers in Leeds</h1>
      <img src="/van.jpg"><img src="/team.jpg" alt="Our team">
      <a href="/boilers">Boilers</a></body></html>`,
    fieldData: {
      status: "ok",
      data: {
        scope: "site",
        key: "https://www.example-plumbing.test",
        collectedTo: null,
        lcp: { p75: 3400, rating: "needs_improvement" },
        inp: { p75: 160, rating: "good" },
        cls: { p75: 0.04, rating: "good" },
      },
    },
  });
  const now = new Date();
  const tasks = syncAuditTasks([], report, now).map((task, i) =>
    i === 1 ? { ...task, owner: "Priya (web developer)" } : task,
  );
  const state: WorkspaceState = {
    organizationName: "Example Plumbing (sample)",
    websiteDomain: "https://www.example-plumbing.test",
    marketLocale: "Leeds, United Kingdom",
    plan: "starter",
    agentMode: "supervised",
    monthlyArticlesUsed: 0,
    monthlyArticlesLimit: 4,
    businessProfile: extractedProfile,
    latestAudit: report,
    keywords: [],
    competitors: [],
    articles: [],
    tasks,
    gscMetrics: [],
    recommendations: [],
    integrations: [],
    // The action list shows the engine's worked example: a made-up bakery.
    analysis: await analyse(bakery(), { today: AS_OF, writer: null }),
  };
  return (
    <WorkspaceShell
      workspaceId="preview"
      controls={
        <span className="previewNote">
          Design preview with made-up businesses (the action list uses a sample bakery). Nothing here is saved.
        </span>
      }
      expires={now.getTime() + 6 * 86_400_000}
      scansEnabled={false}
      view={view}
      initialState={state}
    />
  );
}
