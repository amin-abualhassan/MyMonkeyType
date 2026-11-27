import { useMemo, useState } from "react";

/** The preview lists the whole session up to this many snippets. */
const PREVIEW_LIMIT = 400;
import {
  SORT_LABELS,
  SORTS,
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
import { Section } from "../components/FilterControls.tsx";
import { FilterSections } from "../components/FilterSections.tsx";
import { ModeSettings } from "./ModeSettings.tsx";
import { useSelection } from "./selection.ts";
import { useData } from "../../data/store.ts";
import { defaultRecipe, latestWorstLinesQuery } from "./quick-actions.ts";
import { beginRecipe } from "./recipe-actions.ts";
import { requestStart } from "./run-actions.ts";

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
  setup: fromUrl,
  onChange: pushToUrl,
  onStart,
  onPreset,
  onClose,
}: Props) {
  // The URL is the source of truth, but the router applies it as a
  // low-priority transition: with a big library a control would show its old
  // value for a moment. A local copy updates on the same frame; any change of
  // the URL (back, palette, presets) replaces it.
  const [local, setLocal] = useState({ from: fromUrl, value: fromUrl });
  if (local.from !== fromUrl) setLocal({ from: fromUrl, value: fromUrl });
  const setup = local.from === fromUrl ? local.value : fromUrl;
  const onChange = (next: PracticeSetup) => {
    setLocal({ from: fromUrl, value: next });
    pushToUrl(next);
  };
  const snippets = useContent((s) => s.snippets);
  const { matching, queue } = useSelection(setup);
  const titles = useMemo(
    () => new Map(snippets.map((x) => [x.id, x.title])),
    [snippets],
  );
  const practicePresets = usePresets("practice");
  // P2-7: the quick picks that are actions
  const history = useData((s) => s.attempts);
  const fileRecipes = useContent((s) => s.recipes);
  const editorPresets = usePresets("editor");
  const appearancePresets = usePresets("appearance");
  const store = usePresetStore();
  const [presetName, setPresetName] = useState("");
  const f = setup.filters;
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
              <button
                type="button"
                data-quick="daily"
                title="run your default recipe (Daily unless you changed it)"
                onClick={() => {
                  onClose();
                  beginRecipe(defaultRecipe(store, fileRecipes ?? []), null);
                }}
                className="rounded bg-sub-alt px-2 py-1 text-xs text-text hover:bg-main hover:text-bg"
              >
                {defaultRecipe(store, fileRecipes ?? []).name}
              </button>
              <button
                type="button"
                data-quick="worst-lines"
                title="the worst lines of the snippet you struggled with last, until clean"
                disabled={history.length === 0}
                onClick={() => {
                  const q = latestWorstLinesQuery(
                    snippets,
                    history,
                    Date.now(),
                  );
                  if (q) requestStart(q);
                }}
                className="rounded bg-sub-alt px-2 py-1 text-xs text-text hover:bg-main hover:text-bg disabled:opacity-40"
              >
                Worst lines
              </button>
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

          <FilterSections
            filters={f}
            onChange={(filters) => onChange({ ...setup, filters })}
          />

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
            <ModeSettings session={s} set={setS} />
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
            {queue.slice(0, PREVIEW_LIMIT).map((id, i) => (
              <li
                key={`${id}-${i}`}
                className="truncate text-text"
                data-preview={id}
              >
                <span className="text-sub">{i + 1}.</span>{" "}
                {titles.get(id) ?? id}
              </li>
            ))}
          </ol>
          {queue.length > PREVIEW_LIMIT && (
            <p className="mt-2 text-xs text-sub">
              … and {queue.length - PREVIEW_LIMIT} more
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
