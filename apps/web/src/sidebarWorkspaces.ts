import type { SidebarWorkspace } from "@t3tools/contracts";

import { persistClientSettingsUpdate } from "./hooks/useSettings";
import type { SidebarProjectSnapshot } from "./sidebarProjectGrouping";
import { useUiStateStore } from "./uiStateStore";

export function resolveActiveSidebarWorkspace(
  workspaces: ReadonlyArray<SidebarWorkspace>,
  activeWorkspaceId: string | null,
): SidebarWorkspace | null {
  if (activeWorkspaceId === null) return null;
  return workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null;
}

/** The workspace's projects, with the children of any member parent. */
export function sidebarWorkspaceProjectKeys(
  workspace: SidebarWorkspace,
  parentByChildProjectKey: ReadonlyMap<string, string>,
): ReadonlySet<string> {
  const keys = new Set(workspace.projectKeys);
  for (const [childKey, parentKey] of parentByChildProjectKey) {
    if (keys.has(parentKey)) keys.add(childKey);
  }
  return keys;
}

/**
 * The `environmentId:projectId` refs a workspace shows, or null to show every project.
 * A workspace none of whose projects exist reads as every project, like a project scope.
 */
export function sidebarWorkspaceScopedProjectRefs(
  workspace: SidebarWorkspace | null,
  groups: ReadonlyArray<SidebarProjectSnapshot>,
  parentByChildProjectKey: ReadonlyMap<string, string>,
): ReadonlySet<string> | null {
  if (!workspace) return null;
  const keys = sidebarWorkspaceProjectKeys(workspace, parentByChildProjectKey);
  const refs = groups
    .filter((group) => keys.has(group.projectKey))
    .flatMap((group) =>
      group.memberProjectRefs.map((ref) => `${ref.environmentId}:${ref.projectId}`),
    );
  return refs.length === 0 ? null : new Set(refs);
}

/** Switches workspace; a project picked under the old one may not belong to the new one. */
export function selectSidebarWorkspace(workspaceId: string | null): Promise<unknown> {
  useUiStateStore.getState().setSidebarProjectScopeKeys([]);
  return persistClientSettingsUpdate((current) => ({
    ...current,
    sidebarActiveWorkspaceId: workspaceId,
  }));
}

/** The default project when it is still listed in the workspace, otherwise none. */
export function resolveSidebarWorkspaceDefaultGroup(
  workspace: SidebarWorkspace | null,
  groups: ReadonlyArray<SidebarProjectSnapshot>,
): SidebarProjectSnapshot | null {
  if (!workspace?.defaultProjectKey) return null;
  return (
    groups.find((group) => group.projectKey === workspace.defaultProjectKey && !group.archived) ??
    null
  );
}

export function upsertSidebarWorkspace(
  workspaces: ReadonlyArray<SidebarWorkspace>,
  next: SidebarWorkspace,
): SidebarWorkspace[] {
  return workspaces.some((workspace) => workspace.id === next.id)
    ? workspaces.map((workspace) => (workspace.id === next.id ? next : workspace))
    : [...workspaces, next];
}
