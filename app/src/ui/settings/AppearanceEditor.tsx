import { useEffect } from "react";
import type { AppearanceData } from "../../presets/presets.ts";
import {
  fontStack,
  injectFontFaces,
  MONOSPACE_FONTS,
} from "../../theme/fonts.ts";
import { CLICK_SETS, ERROR_SETS, playSound } from "../../theme/sounds.ts";
import { setAppearance, useCurrentAppearance } from "../appearance.ts";

const control =
  "rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main";
const row = "flex items-center gap-2 text-sm text-text";
const name = "w-36 text-xs text-sub";

type Bool = Exclude<
  {
    [K in keyof AppearanceData]: AppearanceData[K] extends boolean | undefined
      ? K
      : never;
  }[keyof AppearanceData],
  undefined
>;

const TOGGLES: { key: Bool; label: string }[] = [
  { key: "lineNumbers", label: "line numbers" },
  { key: "ligatures", label: "font ligatures" },
  { key: "minimap", label: "minimap" },
  { key: "typedFadeIn", label: "typed characters fade in" },
  { key: "focusMode", label: "focus mode (hide the page while typing)" },
  { key: "liveStats", label: "live stats" },
  { key: "showShape", label: "show the shape of hidden code" },
];

/** Line height that suits a font size in each look. */
export function lineHeightFor(size: number, layout: AppearanceData["layout"]) {
  return Math.round(size * (layout === "vscode" ? 1.35 : 1.6));
}

/** Every appearance option except the theme (§6.2); changes apply and save at once. */
export function AppearanceEditor() {
  const a = useCurrentAppearance();
  useEffect(() => injectFontFaces(), []);
  const set = (patch: Partial<AppearanceData>) => setAppearance(patch);

  return (
    <div className="grid gap-6 sm:grid-cols-2" data-testid="appearance-editor">
      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-1 text-xs text-sub">look</legend>
        <label className={row}>
          <span className={name}>layout</span>
          <select
            className={control}
            data-look="layout"
            value={a.layout}
            onChange={(e) =>
              set({ layout: e.target.value as AppearanceData["layout"] })
            }
          >
            <option value="monkeytype">Monkeytype (centred, large)</option>
            <option value="vscode">VS Code (full width, status bar)</option>
          </select>
        </label>
        <label className={row}>
          <span className={name}>syntax colours</span>
          <select
            className={control}
            data-look="syntax"
            value={a.syntax}
            onChange={(e) =>
              set({ syntax: e.target.value as AppearanceData["syntax"] })
            }
          >
            <option value="palette">from the theme</option>
            <option value="vscode">VS Code</option>
            <option value="off">off</option>
          </select>
        </label>
        <label className={row}>
          <span className={name}>caret</span>
          <select
            className={control}
            data-look="caretStyle"
            value={a.caretStyle}
            onChange={(e) =>
              set({
                caretStyle: e.target.value as AppearanceData["caretStyle"],
              })
            }
          >
            <option value="line">line</option>
            <option value="block">block</option>
            <option value="outline">outline</option>
            <option value="underline">underline</option>
          </select>
        </label>
        <label className={row}>
          <span className={name}>smooth caret</span>
          <select
            className={control}
            data-look="smoothCaret"
            value={a.smoothCaret}
            onChange={(e) =>
              set({
                smoothCaret: e.target.value as AppearanceData["smoothCaret"],
              })
            }
          >
            <option value="off">off</option>
            <option value="fast">fast (85 ms)</option>
            <option value="medium">medium (100 ms)</option>
            <option value="slow">slow (150 ms)</option>
          </select>
        </label>
        <label className={row}>
          <span className={name}>typing line</span>
          <input
            type="range"
            min={0.15}
            max={0.6}
            step={0.05}
            data-look="scrollAnchor"
            value={a.scrollAnchor ?? 0.33}
            onChange={(e) => set({ scrollAnchor: Number(e.target.value) })}
          />
          <span className="text-xs text-sub">
            {Math.round((a.scrollAnchor ?? 0.33) * 100)}% down (Monkeytype look)
          </span>
        </label>
        <label className={row}>
          <span className={name}>ghost text</span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            data-look="ghostOpacity"
            value={a.ghostOpacity}
            onChange={(e) => set({ ghostOpacity: Number(e.target.value) })}
          />
          <span className="text-xs text-sub">
            {Math.round(a.ghostOpacity * 100)}%
          </span>
        </label>
        {TOGGLES.map((t) => (
          <label key={t.key} className={row}>
            <input
              type="checkbox"
              data-look={t.key}
              checked={Boolean(a[t.key])}
              onChange={(e) =>
                set({ [t.key]: e.target.checked } as Partial<AppearanceData>)
              }
            />
            {t.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="min-w-0 space-y-2">
        <legend className="mb-1 text-xs text-sub">font</legend>
        <label className={row}>
          <span className={name}>font</span>
          <select
            className={control}
            data-look="fontFamily"
            value={a.fontFamily}
            onChange={(e) => set({ fontFamily: e.target.value })}
          >
            {MONOSPACE_FONTS.map((f) => (
              <option key={f.family} value={f.family}>
                {f.family}
              </option>
            ))}
          </select>
        </label>
        <label className={row}>
          <span className={name}>size</span>
          <input
            type="number"
            min={10}
            max={40}
            className={`${control} w-16`}
            data-look="fontSize"
            value={a.fontSize}
            onChange={(e) => {
              const size = Math.min(
                40,
                Math.max(10, Number(e.target.value) || 20),
              );
              set({
                fontSize: size,
                lineHeight: lineHeightFor(size, a.layout),
              });
            }}
          />
          <span className="text-xs text-sub">px; line height</span>
          <input
            type="number"
            min={10}
            max={80}
            className={`${control} w-16`}
            data-look="lineHeight"
            value={a.lineHeight}
            onChange={(e) =>
              set({
                lineHeight: Math.min(
                  80,
                  Math.max(a.fontSize, Number(e.target.value) || a.fontSize),
                ),
              })
            }
          />
        </label>
        <p
          className="overflow-hidden rounded bg-sub-alt px-3 py-2 whitespace-pre text-text"
          data-testid="font-sample"
          style={{
            fontFamily: fontStack(a.fontFamily),
            fontSize: Math.min(a.fontSize, 24),
            fontVariantLigatures: a.ligatures ? "normal" : "none",
          }}
        >
          {"def two_sum(nums, target) -> list[int]:  # != =>"}
        </p>

        <p className="pt-3 text-xs text-sub">sounds</p>
        <SoundRow
          label="click sound"
          testId="clickSound"
          sets={CLICK_SETS}
          value={a.clickSound}
          volume={a.volume}
          onChange={(v) => set({ clickSound: v })}
        />
        <SoundRow
          label="error sound"
          testId="errorSound"
          sets={ERROR_SETS}
          value={a.errorSound}
          volume={a.volume}
          onChange={(v) => set({ errorSound: v })}
        />
        <p className="text-xs text-sub">
          the error sound plays when &quot;error sound&quot; is on in the editor
          behaviour.
        </p>
        <label className={row}>
          <span className={name}>volume</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            data-look="volume"
            value={a.volume}
            onChange={(e) => set({ volume: Number(e.target.value) })}
          />
          <span className="text-xs text-sub">
            {Math.round(a.volume * 100)}%
          </span>
        </label>
      </fieldset>
    </div>
  );
}

function SoundRow({
  label,
  testId,
  sets,
  value,
  volume,
  onChange,
}: {
  label: string;
  testId: string;
  sets: readonly { id: string; name: string }[];
  value: string;
  volume: number;
  onChange: (v: string) => void;
}) {
  return (
    <label className={row}>
      <span className={name}>{label}</span>
      <select
        className={control}
        data-look={testId}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          playSound(e.target.value, volume);
        }}
      >
        <option value="off">off</option>
        {sets.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={`${control} hover:text-main disabled:opacity-30`}
        data-testid={`preview-${testId}`}
        disabled={value === "off"}
        onClick={() => playSound(value, Math.max(volume, 0.05))}
      >
        ▶ preview
      </button>
    </label>
  );
}
