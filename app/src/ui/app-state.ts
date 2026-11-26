/**
 * UI state shared across pages: active presets, the running practice
 * session, overlays. Persistent things live in user.json (data/store.ts).
 */
import { useMemo } from "react";
import { create } from "zustand";
import { useContent } from "../content/store.ts";
import type { AttemptRecord } from "../data/schema.ts";
import { updateUser, useData } from "../data/store.ts";
import type { RunState } from "../practice/session-runner.ts";
import {
  allPresets,
  defaultPresetId,
  findPreset,
  presetStoreFromUser,
  type PresetData,
  type PresetKind,
  type PresetStore,
  type Preset,
} from "../presets/presets.ts";
import { bindingsFrom, type Bindings } from "./shortcuts.ts";

type UiState = {
  /** quick-switched presets (null = the default) */
  activeEditor: string | null;
  activeAppearance: string | null;
  drawerOpen: boolean;
  paletteOpen: boolean;
  run: RunState | null;
  /** attempts made in the current run, oldest first */
  runAttempts: AttemptRecord[];
  paused: boolean;
};

export const useUi = create<UiState>(() => ({
  activeEditor: null,
  activeAppearance: null,
  drawerOpen: false,
  paletteOpen: false,
  run: null,
  runAttempts: [],
  paused: false,
}));

export function usePresetStore(): PresetStore {
  const user = useData((s) => s.user);
  return useMemo(
    () =>
      presetStoreFromUser({
        presets: user.presets as PresetStore["presets"],
        defaults: user.defaults,
      }),
    [user.presets, user.defaults],
  );
}

/** Practice presets include the file decks. */
export function useDecks(): Preset<PresetData["practice"]>[] {
  return useContent((s) => s.decks);
}

export function usePresets<K extends PresetKind>(
  kind: K,
): Preset<PresetData[K]>[] {
  const store = usePresetStore();
  const decks = useDecks();
  return allPresets(store, kind, kind === "practice" ? (decks as never) : []);
}

/** The preset in use for a kind: quick-switched, else the default. */
export function useActivePreset<K extends "editor" | "appearance">(
  kind: K,
): Preset<PresetData[K]> {
  const store = usePresetStore();
  const active = useUi((s) =>
    kind === "editor" ? s.activeEditor : s.activeAppearance,
  );
  const id = active ?? defaultPresetId(store, kind);
  return (findPreset(store, kind, id) ??
    findPreset(
      store,
      kind,
      defaultPresetId(
        { ...store, defaults: { ...store.defaults, [kind]: null } },
        kind,
      ),
    )!) as Preset<PresetData[K]>;
}

export function saveStore(next: PresetStore): void {
  updateUser((u) => ({ ...u, presets: next.presets, defaults: next.defaults }));
}

export function useBindings(): Bindings {
  const settings = useData((s) => s.user.settings);
  return useMemo(
    () =>
      bindingsFrom(settings["shortcuts"] as Record<string, string> | undefined),
    [settings],
  );
}

export function saveBindings(bindings: Partial<Bindings>): void {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, shortcuts: bindings },
  }));
}
