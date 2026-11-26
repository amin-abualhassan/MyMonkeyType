import { describe, expect, it } from "vitest";
import {
  MONKEYTYPE_APPEARANCE,
  VSCODE_APPEARANCE,
  type PresetStore,
} from "../presets/presets.ts";
import {
  currentAppearance,
  effectiveAppearance,
  favoriteThemes,
  pickRandomTheme,
  randomThemeSetting,
} from "./appearance-rules.ts";

const store = (over: Partial<PresetStore> = {}): PresetStore => ({
  presets: { editor: [], appearance: [], practice: [] },
  defaults: { editor: null, appearance: null, practice: null },
  ...over,
});

describe("appearance in use", () => {
  it("is the saved look, else the default preset's", () => {
    expect(currentAppearance({}, store())).toEqual(MONKEYTYPE_APPEARANCE);
    expect(
      currentAppearance(
        {},
        store({
          defaults: { editor: null, appearance: "vscode", practice: null },
        }),
      ),
    ).toEqual(VSCODE_APPEARANCE);
    const saved = { ...MONKEYTYPE_APPEARANCE, theme: "dracula" };
    expect(currentAppearance({ appearance: saved }, store())).toEqual(saved);
  });

  it("ignores a saved look that doesn't validate", () => {
    expect(
      currentAppearance({ appearance: { theme: "dracula" } }, store()),
    ).toEqual(MONKEYTYPE_APPEARANCE);
  });

  it("the session's look wins, and a preview only changes the theme", () => {
    const cur = { ...MONKEYTYPE_APPEARANCE, theme: "dracula" };
    expect(effectiveAppearance(cur, store(), null, null)).toBe(cur);
    expect(effectiveAppearance(cur, store(), "vscode", null)).toEqual(
      VSCODE_APPEARANCE,
    );
    expect(effectiveAppearance(cur, store(), "no-such", null)).toBe(cur);
    expect(effectiveAppearance(cur, store(), "vscode", "nord")).toEqual({
      ...VSCODE_APPEARANCE,
      theme: "nord",
    });
  });
});

describe("theme helpers", () => {
  it("random theme never repeats the current one and can use favourites", () => {
    expect(pickRandomTheme("a", ["a", "b"], true, () => 0)).toBe("b");
    expect(pickRandomTheme("a", ["a"], true, () => 0.5)).not.toBe("a");
    const any = pickRandomTheme("serika_dark", [], true, () => 0);
    expect(any).not.toBe("serika_dark");
  });

  it("reads favourites and the random setting defensively", () => {
    expect(favoriteThemes({ favoriteThemes: ["x", 3, "y"] })).toEqual([
      "x",
      "y",
    ]);
    expect(favoriteThemes({})).toEqual([]);
    expect(randomThemeSetting({ randomTheme: "favourites" })).toBe(
      "favourites",
    );
    expect(randomThemeSetting({ randomTheme: "nope" })).toBe("off");
  });
});
