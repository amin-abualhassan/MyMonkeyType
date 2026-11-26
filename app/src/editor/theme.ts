import { monacoTheme, type SyntaxColors } from "../theme/monaco-theme.ts";
import type { Palette } from "../theme/palette.ts";
import { ensurePythonLanguage, monaco } from "./monaco-setup.ts";

let pythonReady: Promise<void> | null = null;
/**
 * Monaco creates a language's tokenizer lazily (on first use); its
 * colorizer waits for it, `tokenize` doesn't. Python is registered only when
 * a typing session starts, so register it too. Resolves once it exists.
 */
export function pythonTokenizerReady(): Promise<void> {
  ensurePythonLanguage();
  pythonReady ??= monaco.editor
    .colorize("pass", "python", { tabSize: 4 })
    .then(() => undefined);
  return pythonReady;
}

/** Python source as lines of tokens (text + Monaco token type), for static highlighting. */
export function tokenizePython(
  code: string,
): { text: string; type: string }[][] {
  const lines = code.split("\n");
  const tokens = monaco.editor.tokenize(code, "python");
  return lines.map((line, i) => {
    const t = tokens[i] ?? [];
    if (t.length === 0) return [{ text: line, type: "" }];
    return t.map((tok, j) => ({
      text: line.slice(tok.offset, t[j + 1]?.offset ?? line.length),
      type: tok.type,
    }));
  });
}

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
