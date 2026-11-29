/**
 * Settings → drills (Phase 2.5): accept either quote style (every snippet,
 * D2.4) and show the expected output before typing (D2.2).
 */
import { updateUser } from "../../data/store.ts";
import {
  DRILL_OPTIONS_KEY,
  type DrillOptions,
} from "../../practice/drill-options.ts";
import { useDrillOptions } from "../practice/selection.ts";

function save(o: DrillOptions) {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [DRILL_OPTIONS_KEY]: o },
  }));
}

export function DrillOptionsEditor() {
  const o = useDrillOptions();
  const toggle = (key: keyof DrillOptions, label: string, hint: string) => (
    <label className="flex items-start gap-2 text-sm text-text">
      <input
        type="checkbox"
        className="mt-1"
        data-drill-option={key}
        checked={o[key]}
        onChange={(e) => save({ ...o, [key]: e.target.checked })}
      />
      <span>
        {label}
        <span className="block text-xs text-sub">{hint}</span>
      </span>
    </label>
  );
  return (
    <div className="space-y-3" data-testid="drill-options">
      {toggle(
        "eitherQuotes",
        "accept either quote style",
        "a string with no quote inside may be typed with ' or \" (every snippet, not only drills)",
      )}
      {toggle(
        "showExpected",
        "show the expected output before typing",
        "drills show “→ result” under the prompt; never for predict-the-output",
      )}
    </div>
  );
}
