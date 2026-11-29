import { useEffect, useEffectEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { toggleMark } from "../data/store.ts";
import { currentSnippet } from "../practice/session-runner.ts";
import { useBindings, useUi } from "./app-state.ts";
import { activeSession } from "./practice/active-session.ts";
import {
  restartSnippet,
  skipSnippet,
  togglePause,
} from "./practice/run-actions.ts";
import { ROUTES } from "./routes.ts";
import { comboFromEvent, type AnyActionId } from "./shortcuts.ts";

/** App shortcuts (§6.3), rebindable in Settings. Keys the editor handles never reach here. */
export function GlobalShortcuts() {
  const bindings = useBindings();
  const navigate = useNavigate();
  const location = useLocation();

  const run = useEffectEvent((action: AnyActionId): boolean => {
    const ui = useUi.getState();
    const onPractice = location.pathname === ROUTES.practice;
    const snippetId = ui.run ? currentSnippet(ui.run) : null;
    switch (action) {
      case "palette":
        useUi.setState({ paletteOpen: !ui.paletteOpen });
        return true;
      case "setup":
        if (!onPractice) void navigate(ROUTES.practice);
        useUi.setState({ drawerOpen: true });
        return true;
      case "pause":
        if (ui.paletteOpen) useUi.setState({ paletteOpen: false });
        else if (ui.drawerOpen) useUi.setState({ drawerOpen: false });
        else if (onPractice) togglePause();
        else return false;
        return true;
      case "restart":
        if (!onPractice) return false;
        restartSnippet();
        return true;
      case "next":
        if (!onPractice) return false;
        skipSnippet();
        return true;
      case "hint":
        activeSession()?.hint();
        return activeSession() !== null;
      case "reveal":
        activeSession()?.reveal();
        return activeSession() !== null;
      case "submit": {
        const s = activeSession();
        if (!s) return false;
        s.submit();
        return true;
      }
      case "star":
      case "flag":
        if (!onPractice || !snippetId) return false;
        toggleMark(action === "star" ? "stars" : "flags", snippetId);
        return true;
    }
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const combo = comboFromEvent(e);
      if (!combo) return;
      const action = (Object.keys(bindings) as AnyActionId[]).find(
        (a) => bindings[a] === combo,
      );
      if (!action) return;
      // inside text fields only the palette and Escape act globally
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inField =
        (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") &&
        !(e.target as HTMLElement).closest(".monaco-editor");
      if (inField && action !== "palette" && action !== "pause") return;
      if (run(action)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [bindings]);

  return null;
}
