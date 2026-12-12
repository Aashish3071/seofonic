import "./workspace.css";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SiteFrame, Intro } from "@/components/CustomerSite";
import { getWorkspaceState } from "@/lib/store/workspace";
import { trialCookie, trialState } from "@/lib/trial";
export const metadata = {
  title: "Workspace trial | Seofonic",
  robots: { index: false },
};
export default async function AppWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; plan?: string }>;
}) {
  const { view, plan } = await searchParams;
  const chosen =
    plan === "Starter" || plan === "Growth" || plan === "Agency" ? plan : "";
  const trial = trialState((await cookies()).get(trialCookie)?.value);
  async function start() {
    "use server";
    const jar = await cookies();
    if (!jar.has(trialCookie)) {
      // Keep the start date after day seven so returning visitors see the expired state.
      jar.set(trialCookie, String(Date.now()), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.VERCEL === "1",
        path: "/",
        maxAge: 365 * 86400,
      });
    }
    redirect("/app" + (view ? "?view=" + encodeURIComponent(view) : ""));
  }
  if (trial.status !== "active") {
    const expired = trial.status === "expired";
    return (
      <SiteFrame>
        <Intro
          tag={chosen || "Seofonic workspace"}
          title={
            expired ? "Your 7-day trial has ended" : "Try Seofonic for 7 days"
          }
        >
          {expired
            ? "There’s no charge. You can still run a free website audit at any time."
            : "Explore the shared sample project, review a draft and check whether an AI answer mentions your business."}
        </Intro>
        <div className="wrap startTrial">
          {!expired && (
            <>
              <p>
                Use sample data only. Changes may reset. The trial starts when
                you click below and uses a cookie in this browser. No card or
                automatic billing.
              </p>
              <form action={start}>
                <button className="action" type="submit">
                  Start 7-day trial
                </button>
              </form>
            </>
          )}
          <div>
            <Link className="line" href="/website-health">
              Free website audit
            </Link>
            <Link className="line" href="/pricing">
              View plans
            </Link>
          </div>
        </div>
      </SiteFrame>
    );
  }
  return (
    <WorkspaceShell
      expires={trial.end}
      scansEnabled={Boolean(
        process.env.OPENAI_API_KEY &&
        (process.env.SEO_SCAN_TOKEN?.length ?? 0) >= 24,
      )}
      view={view}
      initialState={await getWorkspaceState()}
    />
  );
}
