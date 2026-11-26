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
  /** quick-switched editor preset (null = the default) */
  activeEditor: string | null;
  /** a theme shown without saving it (theme picker hover, palette) */
  previewTheme: string | null;
  /** the practice session's appearance preset (`look=`), while on the practice page */
  sessionLook: string | null;
  /** keys are being typed (focus mode hides the chrome until the mouse moves) */
  typing: boolean;
  drawerOpen: boolean;
  paletteOpen: boolean;
  run: RunState | null;
  /** attempts made in the current run, oldest first */
  runAttempts: AttemptRecord[];
  paused: boolean;
};

export const useUi = create<UiState>(() => ({
  activeEditor: null,
  previewTheme: null,
  sessionLook: null,
  typing: false,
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

/** The editor preset in use: quick-switched, else the default. (Appearance: ui/appearance.ts.) */
export function useActivePreset(kind: "editor"): Preset<PresetData["editor"]> {
  const store = usePresetStore();
  const active = useUi((s) => s.activeEditor);
  const id = active ?? defaultPresetId(store, kind);
  return (findPreset(store, kind, id) ??
    findPreset(
      store,
      kind,
      defaultPresetId(
        { ...store, defaults: { ...store.defaults, [kind]: null } },
        kind,
      ),
    )!) as Preset<PresetData["editor"]>;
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
