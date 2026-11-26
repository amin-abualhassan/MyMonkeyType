import { describe, expect, it } from "vitest";
import {
  COLOR_KEYS,
  cssVarName,
  getPalette,
  palettes,
  paletteToCssVars,
} from "./palette.ts";

describe("palettes", () => {
  it("has all 187 Monkeytype palettes with unique names", () => {
    expect(palettes).toHaveLength(187);
    expect(new Set(palettes.map((p) => p.name)).size).toBe(187);
  });

  it("every colour is a hex colour", () => {
    for (const p of palettes) {
      for (const key of COLOR_KEYS) {
        expect(p[key], `${p.name}.${key}`).toMatch(
          /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/,
        );
      }
    }
  });

  it("maps serika_dark to CSS variables", () => {
    const serika = getPalette("serika_dark");
    expect(serika).toBeDefined();
    const vars = paletteToCssVars(serika!);
    expect(vars["--bg"]).toBe("#323437");
    expect(vars["--sub-alt"]).toBe("#2c2e31");
    expect(cssVarName("colorfulErrorExtra")).toBe("--colorful-error-extra");
  });
});
