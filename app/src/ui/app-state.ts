/**
 * UI state shared across pages: active presets, the running practice
 * session, overlays. Persistent things live in user.json (data/store.ts).
 */
import { useMemo } from "react";
import { create } from "zustand";
import { useContent } from "../content/store.ts";
import type { AttemptRecord } from "../data/schema.ts";
import { updateUser, useData } from "../data/store.ts";
import { currentSnippet, type RunState } from "../practice/session-runner.ts";
import { activeSession } from "./practice/active-session.ts";
import {
  allPresets,
  defaultPresetId,
  findPreset,
  presetStoreFromUser,
  unreadablePresets,
  type PresetData,
  type AnyKind,
  type AllData,
  type PresetStore,
  type Preset,
} from "../presets/presets.ts";
import { allBindingsFrom, type AllBindings } from "./shortcuts.ts";

type UiState = {
  /** quick-switched editor preset (null = the default) */
  activeEditor: string | null;
  /** a theme shown without saving it (theme picker hover, palette) */
  previewTheme: string | null;
  /** the practice session's appearance preset (`look=`), while on the practice page */
  sessionLook: string | null;
  /** keys are being typed (focus mode hides the chrome until the mouse moves) */
  typing: boolean;
  /** another page asked the practice page to start this setup (run-actions.requestStart) */
  startRequest: { query: string; n: number } | null;
  drawerOpen: boolean;
  paletteOpen: boolean;
  /** Phase 2.5 "note a miss" box: open with this context (a unit id, or "") */
  missBox: { context: string } | null;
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
  startRequest: null,
  drawerOpen: false,
  paletteOpen: false,
  missBox: null,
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

export function usePresets<K extends AnyKind>(kind: K): Preset<AllData[K]>[] {
  const store = usePresetStore();
  const decks = useDecks();
  const recipes = useContent((s) => s.recipes);
  const extra =
    kind === "practice" ? decks : kind === "recipe" ? (recipes ?? []) : [];
  return allPresets(store, kind, extra as never);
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

/** Saves the preset store; saved presets this app version can't read are kept. */
export function saveStore(next: PresetStore): void {
  updateUser((u) => {
    const keep = unreadablePresets(u);
    return {
      ...u,
      presets: {
        editor: [...next.presets.editor, ...keep.editor],
        appearance: [...next.presets.appearance, ...keep.appearance],
        practice: [...next.presets.practice, ...keep.practice],
        recipe: [...(next.presets.recipe ?? []), ...keep.recipe],
      },
      defaults: next.defaults,
    };
  });
}

export function useBindings(): AllBindings {
  const settings = useData((s) => s.user.settings);
  return useMemo(
    () =>
      allBindingsFrom(
        settings["shortcuts"] as Record<string, string> | undefined,
      ),
    [settings],
  );
}

export function saveBindings(bindings: Partial<AllBindings>): void {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, shortcuts: bindings },
  }));
}

/**
 * Phase 2.5: opens the "note a miss" box (non-blocking). The context is the
 * given unit, else the one in the editor (a sprint's current item), else
 * the run's current snippet.
 */
export function openMissBox(context: string | null): void {
  const run = useUi.getState().run;
  const current = run ? currentSnippet(run) : null;
  const ctx =
    context ??
    activeSession()?.snippetId ??
    (current && !current.startsWith("stream:") ? current : "");
  useUi.setState({ missBox: { context: ctx }, paletteOpen: false });
}
