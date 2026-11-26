/**
 * Palette -> Monaco theme (§6.2). Pure: returns theme data; the editor
 * registers it. Editor backgrounds are transparent: the page colour shows
 * through, and the ghost layer sits underneath the editor.
 */
import type { Palette } from "./palette.ts";
import {
  DARK_PLUS_TOKENS,
  LIGHT_PLUS_TOKENS,
  type TokenColors,
} from "./vscode-themes.ts";

export type SyntaxColors = "palette" | "vscode" | "off";

export type MonacoThemeData = {
  base: "vs" | "vs-dark";
  inherit: boolean;
  rules: { token: string; foreground?: string; fontStyle?: string }[];
  colors: Record<string, string>;
};

const hex6 = (c: string): string => {
  const h = c.replace("#", "");
  if (h.length === 3 || h.length === 4) {
    return h
      .slice(0, 3)
      .split("")
      .map((x) => x + x)
      .join("");
  }
  return h.slice(0, 6);
};

/** Relative luminance (sRGB), to pick a light or dark Monaco base. */
export function luminance(color: string): number {
  const h = hex6(color);
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Mix two colours (0 = a, 1 = b), returns #rrggbb. */
export function mix(a: string, b: string, t: number): string {
  const ha = hex6(a);
  const hb = hex6(b);
  const out = [0, 2, 4].map((i) => {
    const va = parseInt(ha.slice(i, i + 2), 16);
    const vb = parseInt(hb.slice(i, i + 2), 16);
    return Math.round(va + (vb - va) * t)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${out.join("")}`;
}

/** VS Code token colours: the theme's own, else Dark+ or Light+ by background. */
export function vscodeTokens(p: Palette): TokenColors {
  if ("tokens" in p) return (p as Palette & { tokens: TokenColors }).tokens;
  return luminance(p.bg) < 0.4 ? DARK_PLUS_TOKENS : LIGHT_PLUS_TOKENS;
}

/**
 * The colour (and style) a Monaco token type gets in a theme: the rule with
 * the longest matching prefix, like Monaco ("keyword" covers "keyword.python").
 */
export function tokenStyle(
  theme: MonacoThemeData,
  type: string,
): { color: string; fontStyle?: string } {
  let best = theme.rules.find((r) => r.token === "") ?? theme.rules[0];
  let bestLen = -1;
  for (const r of theme.rules) {
    if (!r.token) continue;
    if (
      (type === r.token || type.startsWith(`${r.token}.`)) &&
      r.token.length > bestLen
    ) {
      best = r;
      bestLen = r.token.length;
    }
  }
  return {
    color: `#${best?.foreground ?? "000000"}`,
    ...(best?.fontStyle ? { fontStyle: best.fontStyle } : {}),
  };
}

export function monacoTheme(
  p: Palette,
  syntax: SyntaxColors = "palette",
): MonacoThemeData {
  const dark = luminance(p.bg) < 0.4;
  const text = hex6(p.text);
  let tokenRules: MonacoThemeData["rules"];
  if (syntax === "off") {
    tokenRules = [];
  } else if (syntax === "vscode") {
    const t = vscodeTokens(p);
    tokenRules = [
      { token: "keyword", foreground: hex6(t.keyword) },
      { token: "string", foreground: hex6(t.string) },
      { token: "number", foreground: hex6(t.number) },
      { token: "comment", foreground: hex6(t.comment) },
      { token: "type", foreground: hex6(t.type) },
      { token: "tag", foreground: hex6(t.tag) },
      ...(t.identifier
        ? [{ token: "identifier", foreground: hex6(t.identifier) }]
        : []),
    ];
  } else {
    tokenRules = [
      { token: "keyword", foreground: hex6(p.main) },
      { token: "string", foreground: hex6(mix(p.text, p.main, 0.45)) },
      { token: "number", foreground: hex6(mix(p.text, p.error, 0.45)) },
      { token: "comment", foreground: hex6(p.sub), fontStyle: "italic" },
      { token: "type", foreground: hex6(mix(p.text, p.caret, 0.3)) },
      { token: "tag", foreground: hex6(mix(p.text, p.main, 0.7)) },
    ];
  }
  return {
    base: dark ? "vs-dark" : "vs",
    inherit: false,
    rules: [{ token: "", foreground: text }, ...tokenRules],
    colors: {
      "editor.background": "#00000000",
      "editor.foreground": `#${text}`,
      "editorCursor.foreground": `#${hex6(p.caret)}`,
      // block carets show the character under them in the page colour
      "editorCursor.background": `#${hex6(p.bg)}`,
      "editorLineNumber.foreground": `#${hex6(p.sub)}`,
      "editorLineNumber.activeForeground": `#${hex6(p.main)}`,
      "editor.selectionBackground": `#${hex6(p.subAlt)}`,
      "editor.inactiveSelectionBackground": `#${hex6(p.subAlt)}`,
      "editor.lineHighlightBackground": `#${hex6(p.subAlt)}80`,
      "editor.lineHighlightBorder": "#00000000",
      "editorIndentGuide.background1": `#${hex6(p.subAlt)}`,
      "editorIndentGuide.activeBackground1": `#${hex6(p.sub)}`,
      "editorBracketMatch.background": "#00000000",
      "editorBracketMatch.border": `#${hex6(p.sub)}`,
      "editorWidget.background": `#${hex6(p.subAlt)}`,
      "editorSuggestWidget.background": `#${hex6(p.subAlt)}`,
      "editorSuggestWidget.foreground": `#${text}`,
      "editorSuggestWidget.selectedBackground": `#${hex6(p.bg)}`,
      "editorGutter.background": "#00000000",
      "scrollbarSlider.background": `#${hex6(p.sub)}40`,
      "scrollbarSlider.hoverBackground": `#${hex6(p.sub)}80`,
      "scrollbarSlider.activeBackground": `#${hex6(p.sub)}a0`,
    },
  };
}
