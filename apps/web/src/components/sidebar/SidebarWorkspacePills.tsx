import type { SidebarWorkspace } from "@t3tools/contracts";
import { groupIconFallbacks } from "@t3tools/client-runtime/state/project-grouping";
import { T, useGT } from "gt-react";
import { PencilIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { cn, randomUUID } from "~/lib/utils";
import { persistClientSettingsUpdate } from "../../hooks/useSettings";
import type { SidebarProjectSnapshot } from "../../sidebarProjectGrouping";
import { upsertSidebarWorkspace } from "../../sidebarWorkspaces";
import { ProjectFavicon } from "../ProjectFavicon";
import { Button } from "../ui/button";
import { CheckboxMark } from "../ui/checkbox";
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import {
  Menu,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemLabel,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from "../ui/menu";
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "../ui/select";
import { toastManager } from "../ui/toast";

const NO_DEFAULT_PROJECT = "";

function saveWorkspaces(
  update: (input: { workspaces: ReadonlyArray<SidebarWorkspace>; activeId: string | null }) => {
    workspaces: SidebarWorkspace[];
    activeId: string | null;
  },
  failureTitle: string,
) {
  void persistClientSettingsUpdate((current) => {
    const next = update({
      workspaces: current.sidebarWorkspaces,
      activeId: current.sidebarActiveWorkspaceId,
    });
    return {
      ...current,
      sidebarWorkspaces: next.workspaces,
      sidebarActiveWorkspaceId: next.activeId,
    };
  }).catch((error) => {
    console.error(failureTitle, error);
    toastManager.add({ type: "error", title: failureTitle });
  });
}

function WorkspacePill(props: {
  readonly label: string;
  readonly active: boolean;
  readonly icon?: SidebarProjectSnapshot | null | undefined;
  readonly onSelect: () => void;
  readonly onEdit?: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={props.active}
      onClick={props.onSelect}
      onContextMenu={
        props.onEdit
          ? (event) => {
              event.preventDefault();
              props.onEdit?.();
            }
          : undefined
      }
      className={cn(
        "flex h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
        props.active
          ? "bg-sidebar-row-active text-sidebar-foreground"
          : "text-sidebar-muted-foreground hover:bg-sidebar-row-hover hover:text-sidebar-foreground",
      )}
    >
      {props.icon ? (
        <ProjectFavicon
          project={props.icon}
          fallbackProjects={groupIconFallbacks(props.icon.memberProjects, props.icon)}
          className="size-3.5"
        />
      ) : null}
      <span className="max-w-32 truncate">{props.label}</span>
    </button>
  );
}

/** Workspace switcher above the sidebar search. Right-click a workspace to edit it. */
export function SidebarWorkspacePills(props: {
  readonly workspaces: ReadonlyArray<SidebarWorkspace>;
  readonly activeWorkspaceId: string | null;
  /** Open projects in menu order, children after their parent. */
  readonly projectGroups: ReadonlyArray<SidebarProjectSnapshot>;
  readonly parentByChildProjectKey: ReadonlyMap<string, string>;
  readonly onSelect: (workspaceId: string | null) => void;
}) {
  const gt = useGT();
  const [editing, setEditing] = useState<SidebarWorkspace | "new" | null>(null);
  const groupByKey = new Map(props.projectGroups.map((group) => [group.projectKey, group]));
  const activeExists = props.workspaces.some(
    (workspace) => workspace.id === props.activeWorkspaceId,
  );
  return (
    <>
      <div
        role="toolbar"
        aria-label={gt`Workspaces`}
        className="flex items-center gap-1 overflow-x-auto px-0.5 pb-1 [scrollbar-width:none]"
      >
        <WorkspacePill
          label={gt({ context: "workspace pill that shows every project" })`All`}
          active={!activeExists}
          onSelect={() => props.onSelect(null)}
        />
        {props.workspaces.map((workspace) => (
          <WorkspacePill
            key={workspace.id}
            label={workspace.name}
            active={workspace.id === props.activeWorkspaceId}
            icon={workspace.defaultProjectKey ? groupByKey.get(workspace.defaultProjectKey) : null}
            onSelect={() => props.onSelect(workspace.id)}
            onEdit={() => setEditing(workspace)}
          />
        ))}
        {props.workspaces.length === 0 ? (
          <Button
            size="icon-xs"
            variant="ghost-muted"
            className="shrink-0"
            aria-label={gt`New workspace`}
            title={gt`New workspace`}
            onClick={() => setEditing("new")}
          >
            <PlusIcon className="size-3.5" />
          </Button>
        ) : (
          <Menu>
            <MenuTrigger
              render={
                <Button
                  size="icon-xs"
                  variant="ghost-muted"
                  className="shrink-0"
                  aria-label={gt`Manage workspaces`}
                  title={gt`Manage workspaces`}
                />
              }
            >
              <PlusIcon className="size-3.5" />
            </MenuTrigger>
            <MenuPopup align="start">
              <MenuItem onClick={() => setEditing("new")}>
                <PlusIcon />
                <MenuItemLabel>{gt`New workspace`}</MenuItemLabel>
              </MenuItem>
              <MenuSeparator />
              <MenuGroup>
                <MenuGroupLabel>{gt`Edit workspace`}</MenuGroupLabel>
                {props.workspaces.map((workspace) => {
                  const icon = workspace.defaultProjectKey
                    ? groupByKey.get(workspace.defaultProjectKey)
                    : undefined;
                  return (
                    <MenuItem key={workspace.id} onClick={() => setEditing(workspace)}>
                      {icon ? (
                        <ProjectFavicon
                          project={icon}
                          fallbackProjects={groupIconFallbacks(icon.memberProjects, icon)}
                          className="size-3.5"
                        />
                      ) : (
                        <PencilIcon />
                      )}
                      <MenuItemLabel>{workspace.name}</MenuItemLabel>
                    </MenuItem>
                  );
                })}
              </MenuGroup>
            </MenuPopup>
          </Menu>
        )}
      </div>
      {editing !== null ? (
        <SidebarWorkspaceDialog
          key={editing === "new" ? "new" : editing.id}
          workspace={editing === "new" ? null : editing}
          projectGroups={props.projectGroups}
          parentByChildProjectKey={props.parentByChildProjectKey}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </>
  );
}

function SidebarWorkspaceDialog(props: {
  readonly workspace: SidebarWorkspace | null;
  readonly projectGroups: ReadonlyArray<SidebarProjectSnapshot>;
  readonly parentByChildProjectKey: ReadonlyMap<string, string>;
  readonly onClose: () => void;
}) {
  const gt = useGT();
  const [name, setName] = useState(props.workspace?.name ?? "");
  const [projectKeys, setProjectKeys] = useState<readonly string[]>(
    props.workspace?.projectKeys ?? [],
  );
  const [defaultProjectKey, setDefaultProjectKey] = useState(
    props.workspace?.defaultProjectKey ?? NO_DEFAULT_PROJECT,
  );
  const selected = new Set(projectKeys);
  const includedByParent = (key: string) => {
    const parentKey = props.parentByChildProjectKey.get(key);
    return parentKey !== undefined && selected.has(parentKey);
  };
  const memberGroups = props.projectGroups.filter(
    (group) => selected.has(group.projectKey) || includedByParent(group.projectKey),
  );
  const effectiveDefault = memberGroups.some((group) => group.projectKey === defaultProjectKey)
    ? defaultProjectKey
    : NO_DEFAULT_PROJECT;
  const trimmedName = name.trim();
  const canSave = trimmedName.length > 0 && memberGroups.length > 0;

  const toggleProject = (key: string) =>
    setProjectKeys((current) =>
      current.includes(key) ? current.filter((candidate) => candidate !== key) : [...current, key],
    );

  const save = () => {
    if (!canSave) return;
    const next: SidebarWorkspace = {
      id: props.workspace?.id ?? randomUUID(),
      name: trimmedName,
      projectKeys: projectKeys.filter((key) => !includedByParent(key)),
      defaultProjectKey: effectiveDefault === NO_DEFAULT_PROJECT ? null : effectiveDefault,
    };
    saveWorkspaces(
      ({ workspaces, activeId }) => ({
        workspaces: upsertSidebarWorkspace(workspaces, next),
        activeId: props.workspace ? activeId : next.id,
      }),
      gt`Could not save workspace`,
    );
    props.onClose();
  };

  const remove = () => {
    const workspaceId = props.workspace?.id;
    if (!workspaceId) return;
    saveWorkspaces(
      ({ workspaces, activeId }) => ({
        workspaces: workspaces.filter((workspace) => workspace.id !== workspaceId),
        activeId: activeId === workspaceId ? null : activeId,
      }),
      gt`Could not delete workspace`,
    );
    props.onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle>{props.workspace ? gt`Edit workspace` : gt`New workspace`}</DialogTitle>
          <DialogDescription>
            <T>
              The sidebar lists only these projects while the workspace is picked. New threads go to
              its default project.
            </T>
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <T>Name</T>
              <Input
                value={name}
                autoFocus
                placeholder={gt`Work`}
                onChange={(event) => setName(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") save();
                }}
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">
                <T>Projects</T>
              </span>
              <div className="flex max-h-64 flex-col overflow-y-auto rounded-md border p-1">
                {props.projectGroups.map((group) => {
                  const inherited = includedByParent(group.projectKey);
                  const checked = inherited || selected.has(group.projectKey);
                  const isChild = props.parentByChildProjectKey.has(group.projectKey);
                  return (
                    <button
                      key={group.projectKey}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      disabled={inherited}
                      onClick={() => toggleProject(group.projectKey)}
                      className="flex items-center gap-2 rounded px-2 py-1.5 text-start text-sm hover:bg-accent disabled:opacity-64"
                    >
                      {isChild ? <span className="w-3 shrink-0" aria-hidden /> : null}
                      <CheckboxMark checked={checked} />
                      <ProjectFavicon
                        project={group}
                        fallbackProjects={groupIconFallbacks(group.memberProjects, group)}
                        className="size-4 shrink-0"
                        defer
                      />
                      <span className="min-w-0 truncate">{group.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <T>Default project</T>
              <Select
                value={effectiveDefault}
                onValueChange={(value) => {
                  if (typeof value === "string") setDefaultProjectKey(value);
                }}
              >
                <SelectTrigger size="sm" aria-label={gt`Default project`}>
                  <SelectValue>
                    {memberGroups.find((group) => group.projectKey === effectiveDefault)
                      ?.displayName ?? gt`None`}
                  </SelectValue>
                </SelectTrigger>
                <SelectPopup alignItemWithTrigger={false}>
                  <SelectItem hideIndicator value={NO_DEFAULT_PROJECT}>
                    <T>None</T>
                  </SelectItem>
                  {memberGroups.map((group) => (
                    <SelectItem hideIndicator key={group.projectKey} value={group.projectKey}>
                      {group.displayName}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
            </label>
          </div>
        </DialogPanel>
        <DialogFooter>
          {props.workspace ? (
            <Button type="button" variant="destructive-outline" size="sm" onClick={remove}>
              <T>Delete</T>
            </Button>
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={props.onClose}>
            <T>Cancel</T>
          </Button>
          <Button type="button" size="sm" disabled={!canSave} onClick={save}>
            <T>Save</T>
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
