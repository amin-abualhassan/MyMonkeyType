import palettesJson from "./palettes.json";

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

const byName = new Map(palettes.map((p) => [p.name, p]));

export function getPalette(name: string): Palette | undefined {
  return byName.get(name);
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
}
