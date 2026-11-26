import { describe, expect, it } from "vitest";
import {
  luminance,
  monacoTheme,
  tokenStyle,
  vscodeTokens,
} from "./monaco-theme.ts";
import {
  ALL_THEMES,
  COLOR_KEYS,
  getPalette,
  palettes,
  paletteToCssVars,
  themeLabel,
} from "./palette.ts";
import {
  DARK_PLUS_TOKENS,
  LIGHT_PLUS_TOKENS,
  VSCODE_THEMES,
} from "./vscode-themes.ts";

const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/;
/** "#abc" / "#abcd" / "#aabbcc" / "#aabbccdd" -> "aabbcc" */
const rgb = (c: string) => {
  const h = c.slice(1);
  return h.length <= 4
    ? [...h.slice(0, 3)].map((x) => x + x).join("")
    : h.slice(0, 6);
};
const RULE_HEX = /^[0-9a-f]{6}$/;

describe("every theme (187 palettes + 4 VS Code)", () => {
  it("is listed once, Monkeytype palettes first", () => {
    expect(ALL_THEMES).toHaveLength(191);
    expect(new Set(ALL_THEMES.map((t) => t.name)).size).toBe(191);
    expect(ALL_THEMES.slice(0, 187)).toEqual(palettes);
    for (const t of VSCODE_THEMES) expect(getPalette(t.name)).toBe(t);
  });

  for (const theme of ALL_THEMES) {
    it(`${theme.name}: CSS variables and a valid Monaco theme in all syntax modes`, () => {
      const vars = paletteToCssVars(theme);
      expect(Object.keys(vars)).toHaveLength(COLOR_KEYS.length);
      for (const syntax of ["palette", "vscode", "off"] as const) {
        const m = monacoTheme(theme, syntax);
        expect(m.base).toBe(luminance(theme.bg) < 0.4 ? "vs-dark" : "vs");
        for (const [key, value] of Object.entries(m.colors)) {
          expect(value, `${theme.name} ${syntax} ${key}`).toMatch(HEX);
        }
        for (const r of m.rules) {
          expect(r.foreground, `${theme.name} ${syntax} ${r.token}`).toMatch(
            RULE_HEX,
          );
        }
        // the default rule is the text colour; the cursor is the caret
        expect(m.rules[0]).toEqual({
          token: "",
          foreground: m.colors["editor.foreground"]!.slice(1),
        });
        expect(m.colors["editor.foreground"]).toBe(`#${rgb(theme.text)}`);
        expect(m.colors["editorCursor.foreground"]).toBe(
          `#${rgb(theme.caret)}`,
        );
        if (syntax === "off") expect(m.rules).toHaveLength(1);
        // the editor stays transparent so the page and ghost layer show through
        expect(m.colors["editor.background"]).toBe("#00000000");
      }
      expect(themeLabel(theme.name).length).toBeGreaterThan(0);
    });
  }
});

describe("syntax colours", () => {
  it("palette mode: keywords in main, comments in sub", () => {
    const p = getPalette("serika_dark")!;
    const rules = Object.fromEntries(
      monacoTheme(p, "palette").rules.map((r) => [r.token, r.foreground]),
    );
    expect(rules["keyword"]).toBe("e2b714");
    expect(rules["comment"]).toBe("646669");
  });

  it("VS Code mode uses the theme's own tokens, else Dark+ / Light+ by background", () => {
    const monokai = getPalette("vscode_monokai")!;
    expect(vscodeTokens(monokai).keyword).toBe("#f92672");
    expect(vscodeTokens(getPalette("serika_dark")!)).toBe(DARK_PLUS_TOKENS);
    expect(vscodeTokens(getPalette("serika")!)).toBe(LIGHT_PLUS_TOKENS);
    const light = monacoTheme(getPalette("vscode_light_plus")!, "vscode");
    expect(light.base).toBe("vs");
    expect(light.rules.find((r) => r.token === "keyword")?.foreground).toBe(
      "0000ff",
    );
  });

  it("labels", () => {
    expect(themeLabel("serika_dark")).toBe("serika dark");
    expect(themeLabel("vscode_dark_plus")).toBe("VS Code Dark+");
  });
});

describe("tokenStyle (static highlighting with a theme's rules)", () => {
  it("picks the longest matching rule, like Monaco", () => {
    const t = monacoTheme(getPalette("serika_dark")!, "palette");
    expect(tokenStyle(t, "keyword.python").color).toBe("#e2b714");
    expect(tokenStyle(t, "comment.python")).toEqual({
      color: "#646669",
      fontStyle: "italic",
    });
    // no rule: the default text colour
    expect(tokenStyle(t, "delimiter.parenthesis.python").color).toBe("#d1d0c5");
    expect(tokenStyle(t, "").color).toBe("#d1d0c5");
  });
});
