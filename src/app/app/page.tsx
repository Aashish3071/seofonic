import "./workspace.css";
export const metadata = {
  title: "Demo workspace | Seofonic",
  robots: { index: false },
};
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { getWorkspaceState } from "@/lib/store/workspace";

export const dynamic = "force-dynamic";

export default async function AppWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const initialState = await getWorkspaceState();
  return <WorkspaceShell view={view} initialState={initialState} />;
}
