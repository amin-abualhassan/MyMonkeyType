/**
 * Settings → spaced repetition (docs/PLAN_PHASE2.md P2-5.1, P2-5.4):
 * retention, limits, the review fade, the rating thresholds, the
 * first-review-of-the-day rule and where new cards come from.
 */
import { updateUser } from "../../data/store.ts";
import type { SrSettings } from "../../practice/srs.ts";
import { usePresets } from "../app-state.ts";
import { useSrSettings } from "../practice/cards.ts";

const control =
  "w-20 rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main";
const row = "flex flex-wrap items-center gap-2 text-sm text-text";
const name = "w-56 text-xs text-sub";

function save(s: SrSettings) {
  updateUser((u) => ({ ...u, settings: { ...u.settings, srs: s } }));
}

export function SrSettingsEditor() {
  const s = useSrSettings();
  const d = s.drillThresholds;
  const practice = usePresets("practice");
  const field = (
    key: string,
    label: string,
    value: number,
    unit: string,
    attrs: { min: number; max: number; step: number },
    set: (v: number) => SrSettings,
  ) => (
    <label className={row}>
      <span className={name}>{label}</span>
      <input
        type="number"
        className={control}
        data-sr={key}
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
  const t = s.thresholds;
  return (
    <div className="space-y-2" data-testid="sr-settings">
      {field(
        "retention",
        "desired retention",
        Math.round(s.retention * 100),
        "%",
        { min: 70, max: 99, step: 1 },
        (v) => ({ ...s, retention: v / 100 }),
      )}
      {field(
        "maxIntervalDays",
        "maximum interval",
        s.maxIntervalDays,
        "days",
        { min: 1, max: 3650, step: 1 },
        (v) => ({ ...s, maxIntervalDays: v }),
      )}
      {field(
        "newPerDay",
        "new cards per day",
        s.newPerDay,
        "",
        { min: 0, max: 200, step: 1 },
        (v) => ({ ...s, newPerDay: v }),
      )}
      {field(
        "reviewsPerDay",
        "reviews per day",
        s.reviewsPerDay,
        "",
        { min: 0, max: 1000, step: 1 },
        (v) => ({ ...s, reviewsPerDay: v }),
      )}
      {field(
        "learnAheadMin",
        "learn ahead",
        s.learnAheadMin,
        "minutes",
        { min: 0, max: 1440, step: 1 },
        (v) => ({ ...s, learnAheadMin: v }),
      )}
      <label className={row}>
        <span className={name}>review fade</span>
        <select
          className={control.replace("w-20", "w-48")}
          data-sr="reviewFade"
          value={s.reviewFade}
          onChange={(e) =>
            save({
              ...s,
              reviewFade: e.target.value as SrSettings["reviewFade"],
            })
          }
        >
          <option value="2">lines level 2</option>
          <option value="3">lines level 3</option>
          <option value="random">a random recall style</option>
        </select>
      </label>
      <label className={row}>
        <span className={name}>new cards come from</span>
        <select
          className={control.replace("w-20", "w-48")}
          data-sr="newSource"
          value={s.newSource}
          onChange={(e) =>
            save({ ...s, newSource: e.target.value as SrSettings["newSource"] })
          }
        >
          <option value="curriculum">curriculum order</option>
          <option value="weakest-topics">weakest topics first</option>
          <option value="preset">a practice preset</option>
        </select>
        {s.newSource === "preset" && (
          <select
            className={control.replace("w-20", "w-48")}
            data-sr="newPresetId"
            value={s.newPresetId ?? ""}
            onChange={(e) =>
              save({ ...s, newPresetId: e.target.value || null })
            }
          >
            <option value="">(choose)</option>
            {practice.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </label>
      <label className={row}>
        <input
          type="checkbox"
          data-sr="firstReviewOfDayOnly"
          checked={s.firstReviewOfDayOnly}
          onChange={(e) =>
            save({ ...s, firstReviewOfDayOnly: e.target.checked })
          }
        />
        <span className="text-xs text-sub">
          only the first recall of a card each day is a review
        </span>
      </label>
      <p className="pt-2 text-xs text-sub">rating rules (first match wins)</p>
      {field(
        "againAccuracy",
        "again: accuracy under",
        Math.round(t.againAccuracy * 100),
        "%",
        { min: 0, max: 100, step: 1 },
        (v) => ({ ...s, thresholds: { ...t, againAccuracy: v / 100 } }),
      )}
      {field(
        "againHints",
        "…or hints at least",
        t.againHints,
        "",
        { min: 1, max: 20, step: 1 },
        (v) => ({ ...s, thresholds: { ...t, againHints: v } }),
      )}
      {field(
        "hardAccuracy",
        "hard: accuracy under",
        Math.round(t.hardAccuracy * 100),
        "% (or a hint, or many hesitations)",
        { min: 0, max: 100, step: 1 },
        (v) => ({ ...s, thresholds: { ...t, hardAccuracy: v / 100 } }),
      )}
      {field(
        "easyAccuracy",
        "easy: accuracy at least",
        Math.round(t.easyAccuracy * 100),
        "% (no hints, few hesitations, your usual speed)",
        { min: 0, max: 100, step: 1 },
        (v) => ({ ...s, thresholds: { ...t, easyAccuracy: v / 100 } }),
      )}
      <p className="pt-2 text-xs text-sub" data-testid="sr-drill-rules">
        syntax drills: their own new-card budget and rating rule (first match
        wins)
      </p>
      {field(
        "newDrillsPerDay",
        "new drills per day",
        s.newDrillsPerDay,
        "(apart from new problems)",
        { min: 0, max: 200, step: 1 },
        (v) => ({ ...s, newDrillsPerDay: v }),
      )}
      {field(
        "drillAgainFirstKey",
        "again: first key after",
        d.againFirstKeyMs / 1000,
        "s (or a reveal, any hint)",
        { min: 1, max: 600, step: 1 },
        (v) => ({ ...s, drillThresholds: { ...d, againFirstKeyMs: v * 1000 } }),
      )}
      {field(
        "drillAgainPause",
        "…or a pause between keys over",
        d.againHesitationMs / 1000,
        "s",
        { min: 1, max: 600, step: 1 },
        (v) => ({
          ...s,
          drillThresholds: { ...d, againHesitationMs: v * 1000 },
        }),
      )}
      {field(
        "drillAgainAccuracy",
        "…or accuracy under",
        Math.round(d.againAccuracy * 100),
        "%",
        { min: 0, max: 100, step: 1 },
        (v) => ({ ...s, drillThresholds: { ...d, againAccuracy: v / 100 } }),
      )}
      {field(
        "drillHardAccuracy",
        "hard: accuracy under",
        Math.round(d.hardAccuracy * 100),
        "%",
        { min: 0, max: 100, step: 1 },
        (v) => ({ ...s, drillThresholds: { ...d, hardAccuracy: v / 100 } }),
      )}
      {field(
        "drillHardFirstKey",
        "…or first key after",
        d.hardFirstKeyMs / 1000,
        "s",
        { min: 0, max: 600, step: 0.5 },
        (v) => ({ ...s, drillThresholds: { ...d, hardFirstKeyMs: v * 1000 } }),
      )}
      {field(
        "drillEasyFirstKey",
        "easy: 100%, first key within",
        d.easyFirstKeyMs / 1000,
        "s, at your usual drill speed",
        { min: 0, max: 600, step: 0.5 },
        (v) => ({ ...s, drillThresholds: { ...d, easyFirstKeyMs: v * 1000 } }),
      )}
    </div>
  );
}
