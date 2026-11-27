/** Your Phase 2 mode defaults (Settings), read from user.json. */
import { useMemo } from "react";
import { updateUser, useData } from "../../data/store.ts";
import {
  MODE_DEFAULTS_KEY,
  readModeDefaults,
  type ModeDefaults,
} from "../../practice/mode-defaults.ts";

export function useModeDefaults(): ModeDefaults {
  const raw = useData((s) => s.user.settings[MODE_DEFAULTS_KEY]);
  return useMemo(() => readModeDefaults(raw), [raw]);
}

export function saveModeDefaults(d: ModeDefaults): void {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [MODE_DEFAULTS_KEY]: d },
  }));
}
