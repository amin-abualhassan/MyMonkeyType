/**
 * The setup drawer's "order" and "session" sections as components, shared
 * by the drawer and the recipe editor's step settings (each step is set up
 * with the same point-and-click controls as a session). The drawer uses the
 * default test ids; a recipe step passes its own prefix.
 */
import {
  SORT_LABELS,
  SORTS,
  type PracticeSetup,
  type SessionSettings,
  type SortKey,
} from "../../content/filters.ts";
import { usePresets } from "../app-state.ts";
import { Section } from "../components/FilterControls.tsx";
import { ModeSettings } from "./ModeSettings.tsx";
import { QuestionSourceSection } from "../questions/QuestionSourceSection.tsx";

const input =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

export function SortSection({
  setup,
  onChange,
  testPrefix = "setup",
}: {
  setup: PracticeSetup;
  onChange: (s: PracticeSetup) => void;
  testPrefix?: string;
}) {
  return (
    <Section title="order">
      <select
        className={input}
        data-testid={`${testPrefix}-sort`}
        value={setup.sort}
        onChange={(e) =>
          onChange({ ...setup, sort: e.target.value as SortKey })
        }
      >
        {SORTS.map((k) => (
          <option key={k} value={k}>
            {SORT_LABELS[k]}
          </option>
        ))}
      </select>
      {(setup.sort === "random" || setup.sort === "weighted-random") && (
        <button
          type="button"
          className={`${input} ml-2`}
          data-testid={`${testPrefix}-reshuffle`}
          onClick={() =>
            onChange({ ...setup, seed: Math.floor(Math.random() * 1e6) })
          }
        >
          reshuffle
        </button>
      )}
    </Section>
  );
}

export type SessionHide = {
  /** a recipe step sets these itself */
  mode?: boolean;
  fadeStyle?: boolean;
  stream?: boolean;
  size?: boolean;
  fade?: boolean;
};

export function SessionSection({
  session: s,
  set: setS,
  testPrefix = "session",
  sectionTestId = "setup-session",
  title = "session",
  hide = {},
}: {
  session: SessionSettings;
  set: <K extends keyof SessionSettings>(
    key: K,
    value: SessionSettings[K],
  ) => void;
  testPrefix?: string;
  sectionTestId?: string;
  title?: string;
  hide?: SessionHide;
}) {
  const editorPresets = usePresets("editor");
  const appearancePresets = usePresets("appearance");
  const t = (id: string) => `${testPrefix}-${id}`;
  return (
    <Section title={title} testId={sectionTestId}>
      <ModeSettings
        session={s}
        set={setS}
        testPrefix={testPrefix}
        hide={{
          ...(hide.mode ? { mode: true } : {}),
          ...(hide.fadeStyle ? { fadeStyle: true } : {}),
          ...(hide.stream ? { stream: true } : {}),
        }}
      />
      {s.practiceMode === "questions" && (
        // question track (S7): which concepts and questions
        <QuestionSourceSection
          src={s.questions ?? {}}
          onChange={(src) =>
            setS("questions", Object.keys(src).length ? src : undefined)
          }
          testPrefix={`${testPrefix}-qsrc`}
        />
      )}
      {!hide.size && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
          <span className="w-32">size</span>
          <select
            className={input}
            data-testid={t("size-kind")}
            value={s.size.kind}
            onChange={(e) => {
              const kind = e.target.value as "count" | "minutes" | "all";
              setS(
                "size",
                kind === "all"
                  ? { kind }
                  : { kind, n: "n" in s.size ? s.size.n : 10 },
              );
            }}
          >
            <option value="count">snippets</option>
            <option value="minutes">minutes</option>
            <option value="all">all matching</option>
          </select>
          {s.size.kind !== "all" && (
            <input
              type="number"
              min={1}
              className={`${input} w-16`}
              data-testid={t("size-n")}
              value={s.size.n}
              onChange={(e) =>
                setS("size", {
                  kind: s.size.kind as "count" | "minutes",
                  n: Math.max(1, Number(e.target.value) || 1),
                })
              }
            />
          )}
        </div>
      )}
      <label className="flex items-center gap-2 text-xs text-sub">
        <span className="w-32">repeat each</span>
        <input
          type="number"
          min={1}
          className={`${input} w-16`}
          data-testid={t("repeat")}
          value={s.repeatEach}
          onChange={(e) =>
            setS("repeatEach", Math.max(1, Number(e.target.value) || 1))
          }
        />
        <span>times; and until accuracy</span>
        <input
          type="number"
          min={1}
          max={100}
          className={`${input} w-16`}
          data-testid={t("until")}
          value={
            s.repeatUntilAccuracy === null
              ? ""
              : Math.round(s.repeatUntilAccuracy * 100)
          }
          onChange={(e) =>
            setS(
              "repeatUntilAccuracy",
              e.target.value === ""
                ? null
                : Math.min(100, Math.max(1, Number(e.target.value))) / 100,
            )
          }
        />
        <span>%</span>
      </label>
      {!hide.fade && (
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">fade</span>
          <select
            className={input}
            data-testid={t("fade")}
            value={String(s.fade)}
            onChange={(e) =>
              setS(
                "fade",
                e.target.value === "auto"
                  ? "auto"
                  : (Number(e.target.value) as 0 | 1 | 2 | 3),
              )
            }
          >
            <option value="auto">auto (mastered + 1)</option>
            {[0, 1, 2, 3].map((l) => (
              <option key={l} value={l}>
                level {l}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex items-center gap-2 text-xs text-sub">
        <span className="w-32">mistake mode</span>
        <select
          className={input}
          data-testid={t("mode")}
          value={s.mistakeMode}
          onChange={(e) =>
            setS(
              "mistakeMode",
              e.target.value as SessionSettings["mistakeMode"],
            )
          }
        >
          <option value="current">use current</option>
          <option value="strict">strict</option>
          <option value="free">free</option>
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <span className="w-32">editor preset</span>
        <select
          className={input}
          data-testid={t("editor")}
          value={s.editorPreset}
          onChange={(e) => setS("editorPreset", e.target.value)}
        >
          <option value="current">use current</option>
          {editorPresets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <span className="w-32">appearance preset</span>
        <select
          className={input}
          data-testid={t("appearance")}
          value={s.appearancePreset}
          onChange={(e) => setS("appearancePreset", e.target.value)}
        >
          <option value="current">use current</option>
          {appearancePresets.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <input
          type="checkbox"
          data-testid={t("prefill")}
          checked={s.prefill}
          onChange={(e) => setS("prefill", e.target.checked)}
        />
        <span>prefill signatures</span>
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <span className="w-32">notes</span>
        <select
          className={input}
          data-testid={t("notes")}
          value={s.notes}
          onChange={(e) =>
            setS("notes", e.target.value as SessionSettings["notes"])
          }
        >
          <option value="after">show after</option>
          <option value="before">show before</option>
          <option value="off">don&apos;t show</option>
        </select>
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <input
          type="checkbox"
          data-testid={t("prompt")}
          checked={s.promptPanel}
          onChange={(e) => setS("promptPanel", e.target.checked)}
        />
        <span>show the prompt panel</span>
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <span className="w-32">time cap</span>
        <input
          type="number"
          min={1}
          max={180}
          className={`${input} w-16`}
          data-testid={t("cap")}
          placeholder="none"
          value={s.attemptCap ? Math.max(1, Math.round(s.attemptCap / 60)) : ""}
          onChange={(e) => {
            const v = Math.floor(Number(e.target.value));
            setS(
              "attemptCap",
              e.target.value === "" || !(v >= 1) ? null : v * 60,
            );
          }}
        />
        <span>minutes per attempt, from when it is shown</span>
      </label>
    </Section>
  );
}
