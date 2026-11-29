import { useState } from "react";
import { saveBindings, useBindings } from "../app-state.ts";
import {
  actionLabel,
  ALL_ACTION_IDS,
  allDefaultBindings,
  checkBinding,
  comboFromEvent,
  type AnyActionId,
} from "../shortcuts.ts";

/** Rebind app shortcuts (§6.3) with conflict checks against the editor and each other. */
export function ShortcutEditor() {
  const bindings = useBindings();
  const [capturing, setCapturing] = useState<AnyActionId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const btn =
    "rounded px-2 py-0.5 text-xs text-sub hover:bg-sub-alt hover:text-text";
  return (
    <div className="space-y-2" data-testid="shortcut-editor">
      <table className="w-full text-sm">
        <tbody>
          {ALL_ACTION_IDS.map((a) => (
            <tr key={a} data-shortcut={a}>
              <td className="py-1 text-text">{actionLabel(a)}</td>
              <td className="py-1">
                {capturing === a ? (
                  <input
                    autoFocus
                    readOnly
                    data-testid="shortcut-capture"
                    className="w-44 rounded bg-main px-2 py-0.5 text-xs text-bg outline-none"
                    value="press the new keys…"
                    onBlur={() => setCapturing(null)}
                    onKeyDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (
                        e.key === "Escape" &&
                        !e.ctrlKey &&
                        !e.altKey &&
                        a !== "pause"
                      ) {
                        setCapturing(null);
                        return;
                      }
                      const combo = comboFromEvent(e.nativeEvent);
                      if (!combo) return;
                      const check = checkBinding(bindings, a, combo);
                      if (!check.ok) {
                        setError(check.reason);
                        return;
                      }
                      saveBindings({ ...bindings, [a]: check.combo });
                      setError(null);
                      setCapturing(null);
                    }}
                  />
                ) : (
                  <kbd
                    className="rounded bg-sub-alt px-2 py-0.5 font-code text-xs text-text"
                    data-testid="shortcut-combo"
                  >
                    {bindings[a]}
                  </kbd>
                )}
              </td>
              <td className="py-1 text-right">
                <button
                  type="button"
                  className={btn}
                  onClick={() => setCapturing(a)}
                  data-testid="shortcut-change"
                >
                  change
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {error && (
        <p className="text-xs text-error" data-testid="shortcut-error">
          {error}
        </p>
      )}
      <button
        type="button"
        className={btn}
        onClick={() => saveBindings(allDefaultBindings())}
        data-testid="shortcut-reset"
      >
        reset to defaults
      </button>
    </div>
  );
}
