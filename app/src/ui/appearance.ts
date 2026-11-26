/**
 * The appearance in use (§6.2). Unlike editor behaviour (a preset plus a
 * draft you save on purpose), looks are tweaked by eye, so every change is
 * saved at once, like Monkeytype: `settings.appearance` in user.json holds
 * the current look; appearance presets are snapshots you switch to (which
 * copies them in) or save from it. On the practice page a session's
 * `look=` preset and a theme preview (hover, palette) sit on top, unsaved.
 */
import { useMemo } from "react";
import { updateUser, useData } from "../data/store.ts";
import type { AppearanceData, Preset } from "../presets/presets.ts";
import {
  APPEARANCE_FROM_KEY,
  APPEARANCE_KEY,
  currentAppearance,
  effectiveAppearance,
  FAVORITES_KEY,
  favoriteThemes,
  pickRandomTheme,
  RANDOM_THEME_KEY,
  randomThemeSetting,
  storeOf,
  type RandomTheme,
} from "../theme/appearance-rules.ts";
import { usePresetStore, useUi } from "./app-state.ts";

export * from "../theme/appearance-rules.ts";

export function useCurrentAppearance(): AppearanceData {
  const settings = useData((s) => s.user.settings);
  const store = usePresetStore();
  return useMemo(() => currentAppearance(settings, store), [settings, store]);
}

export function useEffectiveAppearance(): AppearanceData {
  const current = useCurrentAppearance();
  const store = usePresetStore();
  const sessionLook = useUi((s) => s.sessionLook);
  const previewTheme = useUi((s) => s.previewTheme);
  return useMemo(
    () => effectiveAppearance(current, store, sessionLook, previewTheme),
    [current, store, sessionLook, previewTheme],
  );
}

/** Changes the current look (saved at once). */
export function setAppearance(patch: Partial<AppearanceData>): void {
  updateUser((u) => ({
    ...u,
    settings: {
      ...u.settings,
      [APPEARANCE_KEY]: {
        ...currentAppearance(u.settings, storeOf(u)),
        ...patch,
      },
    },
  }));
}

/** Switches to an appearance preset: its look becomes the current one. */
export function switchAppearance(p: Preset<AppearanceData>): void {
  updateUser((u) => ({
    ...u,
    settings: {
      ...u.settings,
      [APPEARANCE_KEY]: p.data,
      [APPEARANCE_FROM_KEY]: p.id,
    },
  }));
}

export function useFavoriteThemes(): string[] {
  const settings = useData((s) => s.user.settings);
  return useMemo(() => favoriteThemes(settings), [settings]);
}

export function toggleFavoriteTheme(name: string): void {
  updateUser((u) => {
    const favs = favoriteThemes(u.settings);
    return {
      ...u,
      settings: {
        ...u.settings,
        [FAVORITES_KEY]: favs.includes(name)
          ? favs.filter((f) => f !== name)
          : [...favs, name],
      },
    };
  });
}

export function setRandomTheme(mode: RandomTheme): void {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [RANDOM_THEME_KEY]: mode },
  }));
}

/** Applies the random-theme setting (called when a new snippet starts). */
export function maybeRandomTheme(): void {
  const { user } = useData.getState();
  const mode = randomThemeSetting(user.settings);
  if (mode === "off") return;
  const current = currentAppearance(user.settings, storeOf(user));
  setAppearance({
    theme: pickRandomTheme(
      current.theme,
      favoriteThemes(user.settings),
      mode === "favourites",
    ),
  });
}
