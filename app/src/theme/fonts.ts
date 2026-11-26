/** Local fonts (from Monkeytype): @font-face rules and load-before-measure. */
import manifest from "../assets/fonts/manifest.json";

export type FontInfo = {
  family: string;
  file: string;
  weight: number;
  monospace: boolean;
};

export const FONTS: readonly FontInfo[] = manifest;
export const MONOSPACE_FONTS: readonly FontInfo[] = FONTS.filter(
  (f) => f.monospace,
);

const urls = import.meta.glob<string>("../assets/fonts/*.woff2", {
  query: "?url",
  import: "default",
  eager: true,
});

let injected = false;

/** Adds @font-face rules for every bundled font (once). */
export function injectFontFaces(): void {
  if (injected || typeof document === "undefined") return;
  injected = true;
  const css = FONTS.map((f) => {
    const url = urls[`../assets/fonts/${f.file}`];
    if (!url) return "";
    return `@font-face{font-family:"${f.family}";src:url("${url}") format("woff2");font-weight:${f.weight};font-display:block;}`;
  }).join("\n");
  const style = document.createElement("style");
  style.dataset["mmt"] = "fonts";
  style.textContent = css;
  document.head.append(style);
}

/** Resolves once the font can be measured (Monaco measures glyphs on creation). */
export async function loadFont(family: string, sizePx: number): Promise<void> {
  injectFontFaces();
  try {
    await document.fonts.load(`${sizePx}px "${family}"`);
  } catch {
    // an unknown family falls back to monospace; measuring still works
  }
}

/**
 * Loads the editor font ahead of time (§6.5). Resolves true when it was not
 * loaded before, so the caller can have Monaco remeasure once.
 */
export async function preloadFont(
  family: string,
  sizePx: number,
): Promise<boolean> {
  injectFontFaces();
  const spec = `${sizePx}px "${family}"`;
  let ready: boolean;
  try {
    ready = document.fonts.check(spec);
  } catch {
    ready = false;
  }
  if (ready) return false;
  await loadFont(family, sizePx);
  return true;
}

export function fontStack(family: string): string {
  return `"${family}", ui-monospace, monospace`;
}
