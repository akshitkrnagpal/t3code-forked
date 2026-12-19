import { T, useGT } from "gt-react";
import { LayersIcon } from "lucide-react";

import { useClientSettings } from "../hooks/useSettings";
import { resolveActiveSidebarWorkspace, selectSidebarWorkspace } from "../sidebarWorkspaces";
import {
  ADDON_ICON_CLASS,
  ITEM_ICON_CLASS,
  type CommandPaletteActionItem,
  type CommandPaletteSubmenuItem,
} from "./CommandPalette.logic";

/** Switches the sidebar workspace; absent until a workspace exists. */
export function useCommandPaletteWorkspaceItem(): CommandPaletteSubmenuItem | null {
  const gt = useGT();
  const workspaces = useClientSettings((settings) => settings.sidebarWorkspaces);
  const activeWorkspaceId = useClientSettings((settings) => settings.sidebarActiveWorkspaceId);
  if (workspaces.length === 0) return null;
  const activeId = resolveActiveSidebarWorkspace(workspaces, activeWorkspaceId)?.id ?? null;
  const current = (
    <span className="text-xs text-muted-foreground/70">
      <T context="the workspace in use now">Current</T>
    </span>
  );
  const option = (id: string | null, title: string): CommandPaletteActionItem => ({
    kind: "action",
    value: `workspace:${id ?? "all"}`,
    title,
    searchTerms: [title, "workspace"],
    icon: <LayersIcon className={ITEM_ICON_CLASS} />,
    titleTrailingContent: activeId === id ? current : undefined,
    run: async () => {
      await selectSidebarWorkspace(id);
    },
  });
  return {
    kind: "submenu",
    value: "action:switch-workspace",
    searchTerms: ["switch workspace", "workspace", "projects", "filter"],
    title: gt`Switch workspace`,
    icon: <LayersIcon className={ITEM_ICON_CLASS} />,
    addonIcon: <LayersIcon className={ADDON_ICON_CLASS} />,
    groups: [
      {
        value: "workspaces",
        label: gt`Switch workspace`,
        items: [
          option(null, gt({ context: "workspace pill that shows every project" })`All`),
          ...workspaces.map((workspace) => option(workspace.id, workspace.name)),
        ],
      },
    ],
  };
}
