/**
 * Palette -> Monaco theme (§6.2). Pure: returns theme data; the editor
 * registers it. Editor backgrounds are transparent: the page colour shows
 * through, and the ghost layer sits underneath the editor.
 */
import type { Palette } from "./palette.ts";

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

const VSCODE_DARK_TOKENS = {
  keyword: "569cd6",
  string: "ce9178",
  number: "b5cea8",
  comment: "6a9955",
  type: "4ec9b0",
};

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
    tokenRules = [
      { token: "keyword", foreground: VSCODE_DARK_TOKENS.keyword },
      { token: "string", foreground: VSCODE_DARK_TOKENS.string },
      { token: "number", foreground: VSCODE_DARK_TOKENS.number },
      { token: "comment", foreground: VSCODE_DARK_TOKENS.comment },
      { token: "type", foreground: VSCODE_DARK_TOKENS.type },
    ];
  } else {
    tokenRules = [
      { token: "keyword", foreground: hex6(p.main) },
      { token: "string", foreground: hex6(mix(p.text, p.main, 0.45)) },
      { token: "number", foreground: hex6(mix(p.text, p.error, 0.45)) },
      { token: "comment", foreground: hex6(p.sub), fontStyle: "italic" },
      { token: "type", foreground: hex6(mix(p.text, p.caret, 0.3)) },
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
