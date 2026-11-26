/**
 * Appearance rules without React or the stores (unit-tested): where the
 * look in use comes from, favourites and random themes. See ui/appearance.ts.
 */
import type { UserState } from "../data/schema.ts";
import {
  DATA_SCHEMAS,
  defaultPresetId,
  findPreset,
  MONKEYTYPE_APPEARANCE,
  presetStoreFromUser,
  type AppearanceData,
  type PresetStore,
} from "../presets/presets.ts";
import { ALL_THEMES } from "./palette.ts";

export const APPEARANCE_KEY = "appearance";
/** which preset the current look was last switched to (shown in Settings) */
export const APPEARANCE_FROM_KEY = "appearanceFrom";
export const FAVORITES_KEY = "favoriteThemes";
/** "off" | "all" | "favourites": a random theme for every new snippet */
export const RANDOM_THEME_KEY = "randomTheme";

export type RandomTheme = "off" | "all" | "favourites";

export function storeOf(
  u: Pick<UserState, "presets" | "defaults">,
): PresetStore {
  return presetStoreFromUser({
    presets: u.presets as PresetStore["presets"],
    defaults: u.defaults,
  });
}

/** The saved look, else the default appearance preset's. */
export function currentAppearance(
  settings: Record<string, unknown>,
  store: PresetStore,
): AppearanceData {
  const saved = DATA_SCHEMAS.appearance.safeParse(settings[APPEARANCE_KEY]);
  if (saved.success) return saved.data;
  return (
    findPreset(store, "appearance", defaultPresetId(store, "appearance"))
      ?.data ?? MONKEYTYPE_APPEARANCE
  );
}

/** What is on screen: the session's look (practice page) or the saved one, plus a theme preview. */
export function effectiveAppearance(
  current: AppearanceData,
  store: PresetStore,
  sessionLook: string | null,
  previewTheme: string | null,
): AppearanceData {
  const base =
    (sessionLook && findPreset(store, "appearance", sessionLook)?.data) ||
    current;
  return previewTheme ? { ...base, theme: previewTheme } : base;
}

export function favoriteThemes(settings: Record<string, unknown>): string[] {
  const v = settings[FAVORITES_KEY];
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string")
    : [];
}

export function randomThemeSetting(
  settings: Record<string, unknown>,
): RandomTheme {
  const v = settings[RANDOM_THEME_KEY];
  return v === "all" || v === "favourites" ? v : "off";
}

/** A different theme: from the favourites if asked for (and any are left), else from all. */
export function pickRandomTheme(
  current: string,
  favourites: readonly string[],
  fromFavourites: boolean,
  rnd: () => number = Math.random,
): string {
  const favPool = favourites.filter((n) => n !== current);
  const pool =
    fromFavourites && favPool.length > 0
      ? favPool
      : ALL_THEMES.map((t) => t.name).filter((n) => n !== current);
  if (pool.length === 0) return current;
  return pool[Math.floor(rnd() * pool.length)]!;
}
