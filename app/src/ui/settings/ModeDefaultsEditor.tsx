/**
 * Settings → fill in the blanks / sprints / symbol drills (docs/PLAN_PHASE2.md
 * P2-7): your defaults for each mode, used wherever a setup names no value
 * of its own (the drawer, quick picks, the palette, recipe steps).
 */
import {
  CLOZE_STRATEGIES,
  STREAM_ITEMS,
  STREAM_SECONDS,
  type StreamSize,
} from "../../content/filters.ts";
import type { ModeDefaults } from "../../practice/mode-defaults.ts";
import {
  saveModeDefaults,
  useModeDefaults,
} from "../practice/use-mode-defaults.ts";

const control =
  "rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main";
const row = "flex flex-wrap items-center gap-2 text-sm text-text";
const name = "w-56 text-xs text-sub";

const sizeValue = (s: StreamSize) =>
  s.kind === "seconds" ? `${s.n}s` : String(s.n);
const sizeOf = (v: string): StreamSize =>
  v.endsWith("s")
    ? { kind: "seconds", n: Number(v.slice(0, -1)) }
    : { kind: "items", n: Number(v) };

function SizeSelect({
  testId,
  value,
  onChange,
}: {
  testId: string;
  value: StreamSize;
  onChange: (s: StreamSize) => void;
}) {
  const options = [
    ...STREAM_SECONDS.map((n) => `${n}s`),
    ...STREAM_ITEMS.map(String),
  ];
  const v = sizeValue(value);
  return (
    <select
      className={control}
      data-testid={testId}
      value={v}
      onChange={(e) => onChange(sizeOf(e.target.value))}
    >
      {[...(options.includes(v) ? [] : [v]), ...options].map((o) => (
        <option key={o} value={o}>
          {o.endsWith("s") ? `${o.slice(0, -1)} seconds` : `${o} items`}
        </option>
      ))}
    </select>
  );
}

export function ModeDefaultsEditor({
  section,
}: {
  section: "cloze" | "sprint" | "drill";
}) {
  const d = useModeDefaults();
  const set = (next: Partial<ModeDefaults>) =>
    saveModeDefaults({ ...d, ...next });

  if (section === "cloze")
    return (
      <div className="space-y-2" data-testid="cloze-defaults">
        <div className={row}>
          <span className={name}>blanks on</span>
          {CLOZE_STRATEGIES.map((st) => (
            <label key={st} className="flex items-center gap-1 text-xs">
              <input
                type="checkbox"
                data-testid={`cloze-default-${st}`}
                checked={d.cloze.strategies.includes(st)}
                disabled={
                  d.cloze.strategies.length === 1 &&
                  d.cloze.strategies.includes(st)
                }
                onChange={(e) =>
                  set({
                    cloze: {
                      ...d.cloze,
                      strategies: CLOZE_STRATEGIES.filter((x) =>
                        x === st
                          ? e.target.checked
                          : d.cloze.strategies.includes(x),
                      ),
                    },
                  })
                }
              />
              {st}
            </label>
          ))}
        </div>
        <label className={row}>
          <span className={name}>density</span>
          <select
            className={control}
            data-testid="cloze-default-density"
            value={d.cloze.density}
            onChange={(e) =>
              set({
                cloze: {
                  ...d.cloze,
                  density: e.target.value as ModeDefaults["cloze"]["density"],
                },
              })
            }
          >
            <option value="low">low (~10% of the tokens)</option>
            <option value="medium">medium (~20%)</option>
            <option value="high">high (~35%)</option>
          </select>
        </label>
        <label className={row}>
          <span className={name}>show the length of each blank</span>
          <input
            type="checkbox"
            data-testid="cloze-default-show-length"
            checked={d.cloze.showLength}
            onChange={(e) =>
              set({ cloze: { ...d.cloze, showLength: e.target.checked } })
            }
          />
        </label>
      </div>
    );

  if (section === "sprint")
    return (
      <div className="space-y-2" data-testid="sprint-defaults">
        <label className={row}>
          <span className={name}>length of a sprint</span>
          <SizeSelect
            testId="sprint-default-size"
            value={d.sprint}
            onChange={(sprint) => set({ sprint })}
          />
        </label>
        <p className="text-xs text-sub">
          a sprint with no filters of its own uses idioms and gotchas of at most
          6 lines; a setup or preset can name any other source.
        </p>
      </div>
    );

  return (
    <div className="space-y-2" data-testid="drill-defaults">
      <label className={row}>
        <span className={name}>length of a drill</span>
        <SizeSelect
          testId="drill-default-size"
          value={d.drillSize}
          onChange={(drillSize) => set({ drillSize })}
        />
      </label>
      <label className={row}>
        <span className={name}>symbols drilled at once</span>
        <input
          type="number"
          min={1}
          max={30}
          className={`${control} w-16`}
          data-testid="drill-default-k"
          value={d.drill.k}
          onChange={(e) => {
            const k = Math.floor(Number(e.target.value));
            if (k >= 1 && k <= 30) set({ drill: { ...d.drill, k } });
          }}
        />
      </label>
      <label className={row}>
        <span className={name}>real code fragments</span>
        <input
          type="number"
          min={0}
          max={100}
          step={10}
          className={`${control} w-16`}
          data-testid="drill-default-mix"
          value={Math.round(d.drill.realShare * 100)}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v >= 0 && v <= 100)
              set({ drill: { ...d.drill, realShare: v / 100 } });
          }}
        />
        <span className="text-xs text-sub">% (the rest from templates)</span>
      </label>
    </div>
  );
}
