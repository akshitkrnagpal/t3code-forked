import { ClientSettingsSchema, type ClientSettings } from "@t3tools/contracts";
import * as Schema from "effect/Schema";

import { getLocalStorageItem, setLocalStorageItem } from "./hooks/useLocalStorage";

const CLIENT_SETTINGS_STORAGE_KEY = "t3code:client-settings:v1";

// This build's settings that an older desktop app drops when it decodes the settings
// it stores, as when the app loads this build as a custom frontend. Kept here as well.
const DESKTOP_SETTINGS_EXTRAS_STORAGE_KEY = "t3code:client-settings:desktop-extras:v1";
const DesktopSettingsExtras = Schema.Struct({
  sidebarProjectParents: ClientSettingsSchema.fields.sidebarProjectParents,
  sidebarWorkspaces: ClientSettingsSchema.fields.sidebarWorkspaces,
  sidebarActiveWorkspaceId: ClientSettingsSchema.fields.sidebarActiveWorkspaceId,
});

function hasWindow(): boolean {
  return typeof window !== "undefined";
}

export function readBrowserClientSettings(): ClientSettings | null {
  if (!hasWindow()) {
    return null;
  }

  return getLocalStorageItem(CLIENT_SETTINGS_STORAGE_KEY, ClientSettingsSchema);
}

export function writeBrowserClientSettings(settings: ClientSettings): void {
  if (!hasWindow()) {
    return;
  }

  setLocalStorageItem(CLIENT_SETTINGS_STORAGE_KEY, settings, ClientSettingsSchema);
}

/** Storage events fire only for other tabs' writes; a null key means storage was cleared. */
export function subscribeBrowserClientSettingsWrites(onChange: () => void): () => void {
  if (!hasWindow()) {
    return () => undefined;
  }
  const handleStorage = (event: StorageEvent) => {
    if (event.key === CLIENT_SETTINGS_STORAGE_KEY || event.key === null) {
      onChange();
    }
  };
  const target = window;
  target.addEventListener("storage", handleStorage);
  return () => target.removeEventListener("storage", handleStorage);
}

/** Restores the settings an older desktop app dropped; see `DesktopSettingsExtras`. */
export function withDesktopSettingsExtras(settings: ClientSettings | null): ClientSettings | null {
  if (settings === null || !hasWindow()) return settings;
  try {
    const extras = getLocalStorageItem(DESKTOP_SETTINGS_EXTRAS_STORAGE_KEY, DesktopSettingsExtras);
    return extras === null ? settings : { ...settings, ...extras };
  } catch (error) {
    console.error("[LOCALSTORAGE] Could not read desktop settings extras.", error);
    return settings;
  }
}

export function writeDesktopSettingsExtras(settings: ClientSettings): void {
  if (!hasWindow()) return;
  setLocalStorageItem(
    DESKTOP_SETTINGS_EXTRAS_STORAGE_KEY,
    {
      sidebarProjectParents: settings.sidebarProjectParents,
      sidebarWorkspaces: settings.sidebarWorkspaces,
      sidebarActiveWorkspaceId: settings.sidebarActiveWorkspaceId,
    },
    DesktopSettingsExtras,
  );
}
