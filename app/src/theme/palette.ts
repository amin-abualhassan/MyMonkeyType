import palettesJson from "./palettes.json";
import { VSCODE_THEME_LABELS, VSCODE_THEMES } from "./vscode-themes.ts";

export const COLOR_KEYS = [
  "bg",
  "main",
  "caret",
  "sub",
  "subAlt",
  "text",
  "error",
  "errorExtra",
  "colorfulError",
  "colorfulErrorExtra",
] as const;

export type ColorKey = (typeof COLOR_KEYS)[number];

export type Palette = { name: string; extraCss: boolean } & Record<
  ColorKey,
  string
>;

export const palettes: readonly Palette[] = palettesJson;

export const DEFAULT_PALETTE = "serika_dark";

/** Every theme you can pick: the 187 Monkeytype palettes, then the VS Code themes. */
export const ALL_THEMES: readonly Palette[] = [...palettes, ...VSCODE_THEMES];

const byName = new Map(ALL_THEMES.map((p) => [p.name, p]));

export function getPalette(name: string): Palette | undefined {
  return byName.get(name);
}

/** "serika_dark" -> "serika dark"; VS Code themes by their own names. */
export function themeLabel(name: string): string {
  return VSCODE_THEME_LABELS[name] ?? name.replace(/_/g, " ");
}

/** CSS custom property for a palette colour: subAlt -> --sub-alt. */
export function cssVarName(key: ColorKey): string {
  return `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
}

export function paletteToCssVars(palette: Palette): Record<string, string> {
  return Object.fromEntries(COLOR_KEYS.map((k) => [cssVarName(k), palette[k]]));
}

export function applyPalette(
  palette: Palette,
  root = document.documentElement,
): void {
  for (const [name, value] of Object.entries(paletteToCssVars(palette))) {
    root.style.setProperty(name, value);
  }
  root.dataset["theme"] = palette.name;
  // the page behind everything (index.html paints serika dark before this runs);
  // without it, long pages in a light theme turn dark past the first screen
  root.style.backgroundColor = palette.bg;
}
