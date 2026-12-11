import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { getWorkspaceState } from "@/lib/store/workspace";

export const dynamic = "force-dynamic";

export default async function AppWorkspacePage() {
  const initialState = await getWorkspaceState();
  return <WorkspaceShell initialState={initialState} />;
}
