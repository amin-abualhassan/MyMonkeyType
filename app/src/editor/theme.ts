import { monacoTheme, type SyntaxColors } from "../theme/monaco-theme.ts";
import type { Palette } from "../theme/palette.ts";
import { monaco } from "./monaco-setup.ts";

/** After a font finishes loading: Monaco measures glyphs again (once). */
export function remeasureEditorFonts(): void {
  monaco.editor.remeasureFonts();
}

/** Registers the palette as Monaco's "mmt" theme (all editors share it). */
export function applyMonacoTheme(
  palette: Palette,
  syntax: SyntaxColors = "palette",
): void {
  monaco.editor.defineTheme("mmt", monacoTheme(palette, syntax));
  monaco.editor.setTheme("mmt");
}
