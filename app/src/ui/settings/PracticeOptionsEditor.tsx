import { updateUser } from "../../data/store.ts";
import {
  PRACTICE_OPTIONS_KEY,
  type PracticeOptions,
} from "../../practice/options.ts";
import { usePracticeOptions } from "../practice/selection.ts";

const control =
  "w-20 rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main";
const row = "flex items-center gap-2 text-sm text-text";
const name = "w-56 text-xs text-sub";

function save(o: PracticeOptions) {
  updateUser((u) => ({
    ...u,
    settings: { ...u.settings, [PRACTICE_OPTIONS_KEY]: o },
  }));
}

/** Timing and mastery thresholds (§4.6, §5.3). */
export function PracticeOptionsEditor() {
  const o = usePracticeOptions();
  const field = (
    key: string,
    label: string,
    value: number,
    unit: string,
    attrs: { min: number; max: number; step: number },
    set: (v: number) => PracticeOptions,
  ) => (
    <label className={row}>
      <span className={name}>{label}</span>
      <input
        type="number"
        className={control}
        data-option={key}
        value={value}
        {...attrs}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v) && v >= attrs.min && v <= attrs.max)
            save(set(v));
        }}
      />
      <span className="text-xs text-sub">{unit}</span>
    </label>
  );
  return (
    <div className="space-y-2" data-testid="practice-options">
      {field(
        "idleSec",
        "stop the clock after no key for",
        o.idleSec,
        "s",
        { min: 2, max: 120, step: 1 },
        (v) => ({ ...o, idleSec: v }),
      )}
      {field(
        "hesitationSec",
        "a pause before a key is a hesitation after",
        o.hesitationSec,
        "s",
        { min: 0.5, max: 30, step: 0.5 },
        (v) => ({ ...o, hesitationSec: v }),
      )}
      {field(
        "masteryAccuracy",
        "a fade level is mastered at accuracy",
        Math.round(o.mastery.minAccuracy * 100),
        "% or more",
        { min: 50, max: 100, step: 1 },
        (v) => ({ ...o, mastery: { ...o.mastery, minAccuracy: v / 100 } }),
      )}
      {field(
        "masteryWindow",
        "…in the last",
        o.mastery.window,
        "attempts at that level or higher, all completed without hints",
        { min: 1, max: 10, step: 1 },
        (v) => ({ ...o, mastery: { ...o.mastery, window: v } }),
      )}
    </div>
  );
}
