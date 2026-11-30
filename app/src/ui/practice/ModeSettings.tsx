/**
 * Phase 2 session settings (docs/PLAN_PHASE2.md): practice mode, fade style
 * and each mode's options. Shared by the setup drawer and the recipe editor.
 */
import {
  CLEAN_ACCURACY,
  CLOZE_STRATEGIES,
  STREAM_ITEMS,
  STREAM_SECONDS,
  practiceModeOf,
  type SessionSettings,
  type StreamSize,
} from "../../content/filters.ts";
import type { PracticeMode } from "../../data/schema.ts";
import {
  FADE_STYLES,
  FADE_STYLE_LABELS,
  type FadeStyle,
} from "../../engine/fade-styles.ts";
import { useModeDefaults } from "./use-mode-defaults.ts";

export const MODE_LABELS: Record<PracticeMode, string> = {
  normal: "whole snippets",
  chunk: "chunks (worst lines)",
  cloze: "fill in the blanks",
  sprint: "sprint",
  "symbol-drill": "symbol drill",
  questions: "questions",
  solve: "solve from blank",
};

/** The typing modes the drawer offers (questions and solve from blank have their own quick picks). */
export const TYPING_MODES: readonly PracticeMode[] = [
  "normal",
  "chunk",
  "cloze",
  "sprint",
  "symbol-drill",
];

const input =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

type Props = {
  session: SessionSettings;
  set: <K extends keyof SessionSettings>(
    key: K,
    value: SessionSettings[K],
  ) => void;
  /** test id prefix (the recipe editor has one per step) */
  testPrefix?: string;
  /** controls a recipe step sets on its own (mode, fade style, stream length) */
  hide?: { mode?: boolean; fadeStyle?: boolean; stream?: boolean };
};

export function streamLabel(s: StreamSize): string {
  return s.kind === "seconds" ? `${s.n} s` : `${s.n} items`;
}

export function ModeSettings({
  session: s,
  set,
  testPrefix = "session",
  hide = {},
}: Props) {
  const mode = practiceModeOf(s);
  // what the session would use: its own values, else your defaults (Settings)
  const d = useModeDefaults();
  const cloze = s.cloze ?? d.cloze;
  const stream = s.stream ?? (mode === "symbol-drill" ? d.drillSize : d.sprint);
  const drill = s.drill ?? d.drill;
  const t = (id: string) => `${testPrefix}-${id}`;
  return (
    <>
      {!hide.mode && (
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">practice</span>
          <select
            className={input}
            data-testid={t("pmode")}
            value={mode}
            onChange={(e) => {
              const m = e.target.value as PracticeMode;
              set("practiceMode", m === "normal" ? undefined : m);
            }}
          >
            {(TYPING_MODES.includes(mode)
              ? TYPING_MODES
              : [...TYPING_MODES, mode]
            ).map((m) => (
              <option key={m} value={m}>
                {MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </label>
      )}
      {!hide.fadeStyle && mode !== "symbol-drill" && mode !== "cloze" && (
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">fade style</span>
          <select
            className={input}
            data-testid={t("fade-style")}
            value={s.fadeStyle ?? "lines"}
            onChange={(e) => {
              const v = e.target.value as FadeStyle;
              set("fadeStyle", v === "lines" ? undefined : v);
            }}
          >
            {FADE_STYLES.map((f) => (
              <option key={f} value={f}>
                {FADE_STYLE_LABELS[f]}
              </option>
            ))}
          </select>
          <span>(levels apply to "lines")</span>
        </label>
      )}
      {mode === "chunk" && (
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">until clean</span>
          <input
            type="number"
            min={0}
            className={`${input} w-16`}
            data-testid={t("clean")}
            value={s.repeatUntilClean ?? ""}
            placeholder="off"
            onChange={(e) =>
              set(
                "repeatUntilClean",
                e.target.value === "" || Number(e.target.value) < 1
                  ? null
                  : Math.floor(Number(e.target.value)),
              )
            }
          />
          <span>
            in a row ({Math.round(CLEAN_ACCURACY * 100)}%+, no hints); lines:{" "}
            {s.chunk
              ? `${s.chunk.first + 1}–${s.chunk.last + 1}`
              : "the worst ones"}
          </span>
        </label>
      )}
      {mode === "cloze" && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
            <span className="w-32">blanks</span>
            {CLOZE_STRATEGIES.map((st) => (
              <label key={st} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  data-testid={t(`cloze-${st}`)}
                  checked={cloze.strategies.includes(st)}
                  onChange={(e) =>
                    set("cloze", {
                      ...cloze,
                      strategies: e.target.checked
                        ? CLOZE_STRATEGIES.filter(
                            (x) => x === st || cloze.strategies.includes(x),
                          )
                        : cloze.strategies.filter((x) => x !== st),
                    })
                  }
                />
                {st}
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-sub">
            <span className="w-32">density</span>
            <select
              className={input}
              data-testid={t("density")}
              value={cloze.density}
              onChange={(e) =>
                set("cloze", {
                  ...cloze,
                  density: e.target.value as typeof cloze.density,
                })
              }
            >
              <option value="low">low (~10%)</option>
              <option value="medium">medium (~20%)</option>
              <option value="high">high (~35%)</option>
            </select>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                data-testid={t("show-length")}
                checked={cloze.showLength}
                onChange={(e) =>
                  set("cloze", { ...cloze, showLength: e.target.checked })
                }
              />
              show length
            </label>
          </label>
        </>
      )}
      {!hide.stream && (mode === "sprint" || mode === "symbol-drill") && (
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">length</span>
          <select
            className={input}
            data-testid={t("stream")}
            value={
              stream.kind === "seconds" ? `${stream.n}s` : String(stream.n)
            }
            onChange={(e) => {
              const v = e.target.value;
              set(
                "stream",
                v.endsWith("s")
                  ? { kind: "seconds", n: Number(v.slice(0, -1)) }
                  : { kind: "items", n: Number(v) },
              );
            }}
          >
            {STREAM_SECONDS.map((n) => (
              <option key={`${n}s`} value={`${n}s`}>
                {n} seconds
              </option>
            ))}
            {STREAM_ITEMS.map((n) => (
              <option key={n} value={String(n)}>
                {n} items
              </option>
            ))}
          </select>
        </label>
      )}
      {mode === "symbol-drill" && (
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">real fragments</span>
          <input
            type="number"
            min={0}
            max={100}
            className={`${input} w-16`}
            data-testid={t("drill-mix")}
            value={Math.round(drill.realShare * 100)}
            onChange={(e) =>
              set("drill", {
                ...drill,
                realShare:
                  Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100,
              })
            }
          />
          <span>% (the rest from templates); weakest</span>
          <input
            type="number"
            min={1}
            max={30}
            className={`${input} w-16`}
            data-testid={t("drill-k")}
            value={drill.k}
            onChange={(e) =>
              set("drill", {
                ...drill,
                k: Math.max(1, Math.floor(Number(e.target.value) || 1)),
              })
            }
          />
          <span>symbols</span>
        </label>
      )}
    </>
  );
}
