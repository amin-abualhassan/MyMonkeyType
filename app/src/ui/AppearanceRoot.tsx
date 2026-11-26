import { useEffect } from "react";
import { devHandle } from "../dev/handle.ts";
import { applyMonacoTheme, remeasureEditorFonts } from "../editor/theme.ts";
import { preloadFont } from "../theme/fonts.ts";
import { luminance } from "../theme/monaco-theme.ts";
import { applyPalette, DEFAULT_PALETTE, getPalette } from "../theme/palette.ts";
import { configureSounds } from "../theme/sounds.ts";
import { useUi } from "./app-state.ts";
import { useEffectiveAppearance } from "./appearance.ts";

/** Applies the look in use to the page, Monaco and the sounds. Renders nothing. */
export function AppearanceRoot() {
  const a = useEffectiveAppearance();

  useEffect(() => {
    const palette = getPalette(a.theme) ?? getPalette(DEFAULT_PALETTE)!;
    const root = document.documentElement;
    applyPalette(palette, root);
    root.style.colorScheme = luminance(palette.bg) < 0.4 ? "dark" : "light";
    root.dataset["layout"] = a.layout;
    root.style.setProperty("--ghost-opacity", String(a.ghostOpacity));
    applyMonacoTheme(palette, a.syntax);
    configureSounds({
      click: a.clickSound,
      error: a.errorSound,
      volume: a.volume,
    });
  }, [a]);

  // the editor font is ready before the first snippet (§6.5)
  useEffect(() => {
    void preloadFont(a.fontFamily, a.fontSize).then((loaded) => {
      if (loaded) remeasureEditorFonts();
    });
  }, [a.fontFamily, a.fontSize]);

  useEffect(() => {
    devHandle.previewTheme = (name) => useUi.setState({ previewTheme: name });
    // focus mode: moving the mouse brings the page back
    const show = () => {
      if (useUi.getState().typing) useUi.setState({ typing: false });
    };
    window.addEventListener("mousemove", show);
    return () => {
      devHandle.previewTheme = null;
      window.removeEventListener("mousemove", show);
    };
  }, []);

  return null;
}

/** Focus mode: hide everything but the editor while keys are being typed. */
export function useFocusHidden(): boolean {
  const a = useEffectiveAppearance();
  const typing = useUi((s) => s.typing);
  return a.focusMode && typing;
}

/** Classes for chrome that fades out in focus mode (it stays clickable). */
export function focusClass(hidden: boolean): string {
  return `transition-opacity duration-150 ${hidden ? "opacity-0" : "opacity-100"}`;
}
