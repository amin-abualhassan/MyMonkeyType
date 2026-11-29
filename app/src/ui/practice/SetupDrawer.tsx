import { useMemo, useState } from "react";

/** The preview lists the whole session up to this many snippets. */
const PREVIEW_LIMIT = 400;
import type { PracticeSetup, SessionSettings } from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import {
  saveAs,
  type PracticeData,
  type Preset,
} from "../../presets/presets.ts";
import { saveStore, usePresetStore, usePresets } from "../app-state.ts";
import { Section } from "../components/FilterControls.tsx";
import { FilterSections } from "../components/FilterSections.tsx";
import { SessionSection, SortSection } from "./SetupSections.tsx";
import { useSelection } from "./selection.ts";
import { useData } from "../../data/store.ts";
import { defaultRecipe, latestWorstLinesQuery } from "./quick-actions.ts";
import { DrillQuickPicks } from "./DrillQuickPicks.tsx";
import { QuestionQuickPicks } from "../questions/QuestionQuickPicks.tsx";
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
            <QuestionQuickPicks onDone={onClose} />
            <DrillQuickPicks onDone={onClose} />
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

          <SortSection setup={setup} onChange={onChange} />

          <SessionSection session={s} set={setS} />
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
