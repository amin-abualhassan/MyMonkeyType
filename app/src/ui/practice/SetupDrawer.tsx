import { useState } from "react";
import {
  SORT_LABELS,
  SORTS,
  type PracticeFilters,
  type PracticeSetup,
  type SessionSettings,
  type SortKey,
} from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import {
  saveAs,
  type PracticeData,
  type Preset,
} from "../../presets/presets.ts";
import { saveStore, usePresetStore, usePresets } from "../app-state.ts";
import {
  ChipGroup,
  RangeInput,
  Section,
  YesNoSelect,
} from "../components/FilterControls.tsx";
import { useFacetOptions, useSelection } from "./selection.ts";

type Props = {
  setup: PracticeSetup;
  onChange: (s: PracticeSetup) => void;
  onStart: (s: PracticeSetup) => void;
  onPreset: (p: Preset<PracticeData>) => void;
  onClose: () => void;
};

const input =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

/** The practice setup panel (§5.1): filters, sort, session, presets, live preview. */
export function SetupDrawer({
  setup,
  onChange,
  onStart,
  onPreset,
  onClose,
}: Props) {
  const opts = useFacetOptions();
  const snippets = useContent((s) => s.snippets);
  const { matching, queue } = useSelection(setup);
  const practicePresets = usePresets("practice");
  const editorPresets = usePresets("editor");
  const appearancePresets = usePresets("appearance");
  const store = usePresetStore();
  const [presetName, setPresetName] = useState("");
  const [pick, setPick] = useState("");
  const f = setup.filters;
  const setF = <K extends keyof PracticeFilters>(
    key: K,
    value: PracticeFilters[K],
  ) => {
    const rest = Object.fromEntries(
      Object.entries(f).filter(([k]) => k !== key),
    ) as PracticeFilters;
    const next: PracticeFilters =
      value === undefined ? rest : { ...rest, [key]: value };
    onChange({ ...setup, filters: next });
  };
  const setS = <K extends keyof SessionSettings>(
    key: K,
    value: SessionSettings[K],
  ) => onChange({ ...setup, session: { ...setup.session, [key]: value } });
  const s = setup.session;

  const savePreset = () => {
    if (!presetName.trim()) return;
    const { store: next } = saveAs(store, "practice", presetName, { setup });
    saveStore(next);
    setPresetName("");
  };

  return (
    <div
      role="dialog"
      aria-label="practice setup"
      data-testid="setup-drawer"
      className="fixed inset-y-0 right-0 z-40 flex w-[min(760px,100vw)] flex-col bg-bg shadow-2xl ring-1 ring-sub-alt"
      onKeyDown={(e) => {
        const tag = (e.target as HTMLElement).tagName;
        if (
          e.key === "Enter" &&
          tag !== "INPUT" &&
          tag !== "TEXTAREA" &&
          tag !== "SELECT"
        ) {
          e.preventDefault();
          onStart(setup);
        }
        if (e.key === "Escape") {
          // closing here is the whole action; the global Escape (pause) must not see it
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <header className="flex items-center gap-4 border-b border-sub-alt px-6 py-4">
        <h2 className="text-lg text-text">practice setup</h2>
        <span className="text-sm text-sub" data-testid="match-count">
          {matching.length} matching · {queue.length} in session
        </span>
        <button
          type="button"
          data-testid="setup-start"
          className="ml-auto rounded bg-main px-4 py-1.5 text-sm text-bg hover:opacity-90"
          onClick={() => onStart(setup)}
          autoFocus
        >
          start (enter)
        </button>
        <button
          type="button"
          className="text-sub hover:text-text"
          onClick={onClose}
          aria-label="close setup"
        >
          ✕
        </button>
      </header>

      <div className="grid flex-1 grid-cols-[1fr_240px] overflow-hidden">
        <div className="space-y-6 overflow-y-auto px-6 py-5">
          <Section title="presets" testId="setup-presets">
            <div className="flex flex-wrap gap-1.5">
              {practicePresets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  data-preset={p.id}
                  title={p.data.description ?? ""}
                  onClick={() => onPreset(p)}
                  className="rounded bg-sub-alt px-2 py-1 text-xs text-text hover:bg-main hover:text-bg"
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className={input}
                placeholder="save this setup as…"
                data-testid="setup-save-name"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.stopPropagation();
                    savePreset();
                  }
                }}
              />
              <button
                type="button"
                className={`${input} hover:text-main`}
                onClick={savePreset}
                data-testid="setup-save"
              >
                save as practice preset
              </button>
            </div>
          </Section>

          <Section title="content">
            <ChipGroup
              label="kind"
              testId="kinds"
              options={opts.kinds}
              value={f.kinds}
              onChange={(v) => setF("kinds", v)}
            />
            <ChipGroup
              label="folder"
              testId="paths"
              options={opts.paths}
              value={f.paths}
              onChange={(v) => setF("paths", v)}
            />
            <ChipGroup
              label="topics"
              testId="topics"
              multi
              options={opts.topics}
              value={f.topics}
              onChange={(v) => setF("topics", v)}
            />
            <ChipGroup
              label="patterns"
              testId="patterns"
              multi
              options={opts.patterns}
              value={f.patterns}
              onChange={(v) => setF("patterns", v)}
            />
            <ChipGroup
              label="data structures"
              testId="structures"
              multi
              options={opts.structures}
              value={f.structures}
              onChange={(v) => setF("structures", v)}
            />
            <ChipGroup
              label="tags"
              testId="tags"
              multi
              options={opts.tags}
              value={f.tags}
              onChange={(v) => setF("tags", v)}
            />
            <ChipGroup
              label="difficulty"
              testId="difficulty"
              options={opts.difficulty}
              value={f.difficulty}
              onChange={(v) => setF("difficulty", v)}
            />
            <ChipGroup
              label="sources"
              testId="sources"
              multi
              options={opts.sources}
              value={f.sources}
              onChange={(v) => setF("sources", v)}
            />
            <RangeInput
              label="problem number"
              testId="problemNumber"
              value={f.problemNumber}
              onChange={(v) => setF("problemNumber", v)}
            />
            <RangeInput
              label="typed lines"
              testId="typedLines"
              value={f.typedLines}
              onChange={(v) => setF("typedLines", v)}
            />
            <RangeInput
              label="characters"
              testId="chars"
              value={f.chars}
              onChange={(v) => setF("chars", v)}
            />
            <YesNoSelect
              label="has prompt"
              testId="hasPrompt"
              value={f.hasPrompt}
              onChange={(v) => setF("hasPrompt", v)}
            />
            <YesNoSelect
              label="has prefill"
              testId="hasPrefill"
              value={f.hasPrefill}
              onChange={(v) => setF("hasPrefill", v)}
            />
            <YesNoSelect
              label="has variants"
              testId="hasVariants"
              value={f.hasVariants}
              onChange={(v) => setF("hasVariants", v)}
            />
            <label className="flex items-center gap-2 text-xs text-sub">
              <span className="w-32">search (incl. code)</span>
              <input
                className={`${input} flex-1`}
                data-testid="filter-text"
                placeholder="e.g. heapq, bisect, two pointers"
                value={f.text ?? ""}
                onChange={(e) => setF("text", e.target.value || undefined)}
              />
            </label>
            <div className="flex items-center gap-2 text-xs text-sub">
              <span className="w-32">specific snippets</span>
              <select
                className={`${input} flex-1`}
                data-testid="filter-ids-pick"
                value={pick}
                onChange={(e) => {
                  setPick("");
                  if (e.target.value)
                    setF("ids", [
                      ...new Set([...(f.ids ?? []), e.target.value]),
                    ]);
                }}
              >
                <option value="">add a snippet…</option>
                {snippets.map((sn) => (
                  <option key={sn.id} value={sn.id}>
                    {sn.title}
                  </option>
                ))}
              </select>
            </div>
            {f.ids && f.ids.length > 0 && (
              <div
                className="flex flex-wrap gap-1.5 pl-34"
                data-testid="filter-ids"
              >
                {f.ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="rounded bg-main px-2 py-0.5 text-xs text-bg"
                    onClick={() =>
                      setF(
                        "ids",
                        f.ids!.filter((x) => x !== id).length
                          ? f.ids!.filter((x) => x !== id)
                          : undefined,
                      )
                    }
                  >
                    {snippets.find((x) => x.id === id)?.title ?? id} ✕
                  </button>
                ))}
              </div>
            )}
          </Section>

          <Section title="history">
            <YesNoSelect<"never" | "practised">
              label="practised"
              testId="practised"
              options={["never", "practised"]}
              value={f.practised}
              onChange={(v) => setF("practised", v)}
            />
            <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
              <span className="w-32">last practised</span>
              <span>after</span>
              <input
                type="date"
                className={input}
                data-testid="filter-after"
                value={f.lastPractised?.after ?? ""}
                onChange={(e) =>
                  setF(
                    "lastPractised",
                    cleanDates({
                      ...f.lastPractised,
                      after: e.target.value || undefined,
                    }),
                  )
                }
              />
              <span>before</span>
              <input
                type="date"
                className={input}
                data-testid="filter-before"
                value={f.lastPractised?.before ?? ""}
                onChange={(e) =>
                  setF(
                    "lastPractised",
                    cleanDates({
                      ...f.lastPractised,
                      before: e.target.value || undefined,
                    }),
                  )
                }
              />
              <span>or more than</span>
              <input
                type="number"
                min={0}
                className={`${input} w-16`}
                data-testid="filter-older"
                value={f.lastPractised?.olderThanDays ?? ""}
                onChange={(e) =>
                  setF(
                    "lastPractised",
                    cleanDates({
                      ...f.lastPractised,
                      olderThanDays:
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                    }),
                  )
                }
              />
              <span>days ago</span>
            </div>
            <RangeInput
              label="attempts"
              testId="attempts"
              value={f.attempts}
              onChange={(v) => setF("attempts", v)}
            />
            <RangeInput
              label="best accuracy"
              testId="bestAccuracy"
              unit="%"
              value={f.bestAccuracy}
              onChange={(v) => setF("bestAccuracy", v)}
            />
            <RangeInput
              label="last accuracy"
              testId="lastAccuracy"
              unit="%"
              value={f.lastAccuracy}
              onChange={(v) => setF("lastAccuracy", v)}
            />
            <RangeInput
              label="average accuracy"
              testId="avgAccuracy"
              unit="%"
              value={f.avgAccuracy}
              onChange={(v) => setF("avgAccuracy", v)}
            />
            <RangeInput
              label="best cpm"
              testId="bestCpm"
              value={f.bestCpm}
              onChange={(v) => setF("bestCpm", v)}
            />
            <RangeInput
              label="last cpm"
              testId="lastCpm"
              value={f.lastCpm}
              onChange={(v) => setF("lastCpm", v)}
            />
            <RangeInput
              label="best time"
              testId="bestTimeSec"
              unit="s"
              value={f.bestTimeSec}
              onChange={(v) => setF("bestTimeSec", v)}
            />
            <ChipGroup
              label="trend"
              testId="trend"
              options={opts.trend}
              value={f.trend}
              onChange={(v) => setF("trend", v)}
            />
            <RangeInput
              label="mistakes / 100 chars"
              testId="mistakeRate"
              step={0.1}
              value={f.mistakeRate}
              onChange={(v) => setF("mistakeRate", v)}
            />
            <RangeInput
              label="hints / attempt"
              testId="hintRate"
              step={0.1}
              value={f.hintRate}
              onChange={(v) => setF("hintRate", v)}
            />
            <ChipGroup
              label="mastered fade level"
              testId="mastered"
              options={opts.mastered}
              value={f.mastered}
              onChange={(v) => setF("mastered", v)}
            />
            <YesNoSelect
              label="starred"
              testId="starred"
              value={f.starred}
              onChange={(v) => setF("starred", v)}
            />
            <YesNoSelect
              label="flagged hard"
              testId="flagged"
              value={f.flagged}
              onChange={(v) => setF("flagged", v)}
            />
            <YesNoSelect<"yes" | "no" | "any">
              label="hidden"
              testId="hidden"
              options={["yes", "any"]}
              labels={{ yes: "only hidden", any: "include hidden" }}
              unsetLabel="leave out"
              value={f.hidden === "no" ? undefined : f.hidden}
              onChange={(v) => setF("hidden", v)}
            />
            <YesNoSelect
              label="changed since last"
              testId="changedSinceLast"
              value={f.changedSinceLast}
              onChange={(v) => setF("changedSinceLast", v)}
            />
          </Section>

          <Section title="order">
            <select
              className={input}
              data-testid="setup-sort"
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
                data-testid="setup-reshuffle"
                onClick={() =>
                  onChange({ ...setup, seed: Math.floor(Math.random() * 1e6) })
                }
              >
                reshuffle
              </button>
            )}
          </Section>

          <Section title="session" testId="setup-session">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
              <span className="w-32">size</span>
              <select
                className={input}
                data-testid="session-size-kind"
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
                  data-testid="session-size-n"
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
            <label className="flex items-center gap-2 text-xs text-sub">
              <span className="w-32">repeat each</span>
              <input
                type="number"
                min={1}
                className={`${input} w-16`}
                data-testid="session-repeat"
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
                data-testid="session-until"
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
                      : Math.min(100, Math.max(1, Number(e.target.value))) /
                          100,
                  )
                }
              />
              <span>%</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-sub">
              <span className="w-32">fade</span>
              <select
                className={input}
                data-testid="session-fade"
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
            <label className="flex items-center gap-2 text-xs text-sub">
              <span className="w-32">mistake mode</span>
              <select
                className={input}
                data-testid="session-mode"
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
                data-testid="session-editor"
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
                data-testid="session-appearance"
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
                data-testid="session-prefill"
                checked={s.prefill}
                onChange={(e) => setS("prefill", e.target.checked)}
              />
              <span>prefill signatures</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-sub">
              <span className="w-32">notes</span>
              <select
                className={input}
                data-testid="session-notes"
                value={s.notes}
                onChange={(e) =>
                  setS("notes", e.target.value as SessionSettings["notes"])
                }
              >
                <option value="after">show after</option>
                <option value="before">show before</option>
                <option value="off">don't show</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-sub">
              <input
                type="checkbox"
                data-testid="session-prompt"
                checked={s.promptPanel}
                onChange={(e) => setS("promptPanel", e.target.checked)}
              />
              <span>show the prompt panel</span>
            </label>
          </Section>
        </div>

        <aside
          className="overflow-y-auto border-l border-sub-alt px-4 py-5"
          data-testid="setup-preview"
        >
          <h3 className="mb-2 text-xs text-sub">session preview</h3>
          <ol className="space-y-1 text-xs">
            {queue.slice(0, 40).map((id, i) => (
              <li
                key={`${id}-${i}`}
                className="truncate text-text"
                data-preview={id}
              >
                <span className="text-sub">{i + 1}.</span>{" "}
                {snippets.find((x) => x.id === id)?.title ?? id}
              </li>
            ))}
          </ol>
          {queue.length > 40 && (
            <p className="mt-2 text-xs text-sub">
              … and {queue.length - 40} more
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

function cleanDates(d: {
  after?: string | undefined;
  before?: string | undefined;
  olderThanDays?: number | undefined;
}) {
  const out: { after?: string; before?: string; olderThanDays?: number } = {};
  if (d.after) out.after = d.after;
  if (d.before) out.before = d.before;
  if (d.olderThanDays !== undefined && Number.isFinite(d.olderThanDays))
    out.olderThanDays = d.olderThanDays;
  return Object.keys(out).length ? out : undefined;
}
