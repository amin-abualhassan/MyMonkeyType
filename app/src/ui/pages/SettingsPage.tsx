import { MissesEditor } from "../settings/MissesEditor.tsx";
import { DrillOptionsEditor } from "../settings/DrillOptionsEditor.tsx";
import { QuestionSettingsEditor } from "../settings/QuestionSettingsEditor.tsx";
import { useState } from "react";
import { useContent } from "../../content/store.ts";
import { decodeSetup } from "../../content/setup-url.ts";
import { useData } from "../../data/store.ts";
import type { EditorBehavior } from "../../editor/behavior.ts";
import { LAST_SETUP_KEY, type LastSession } from "../practice/run-actions.ts";
import { useActivePreset, usePresets, useUi } from "../app-state.ts";
import {
  APPEARANCE_FROM_KEY,
  switchAppearance,
  useCurrentAppearance,
} from "../appearance.ts";
import { AppearanceEditor } from "../settings/AppearanceEditor.tsx";
import { DataTransfer } from "../settings/DataTransfer.tsx";
import { PracticeOptionsEditor } from "../settings/PracticeOptionsEditor.tsx";
import { SrSettingsEditor } from "../settings/SrSettingsEditor.tsx";
import { ThemePicker } from "../settings/ThemePicker.tsx";
import { EditorBehaviorEditor } from "../settings/EditorBehaviorEditor.tsx";
import { PresetManager } from "../settings/PresetManager.tsx";
import { RecipeEditor } from "../settings/RecipeEditor.tsx";
import { ModeDefaultsEditor } from "../settings/ModeDefaultsEditor.tsx";
import { ShortcutEditor } from "../settings/ShortcutEditor.tsx";

type Block = {
  id: string;
  title: string;
  keywords: string;
  node: React.ReactNode;
};

/** Settings (§7.4): searchable; presets, behaviour, shortcuts, content problems. */
export function SettingsPage() {
  const [query, setQuery] = useState("");
  const activeEditor = useActivePreset("editor");
  const appearance = useCurrentAppearance();
  const appearancePresets = usePresets("appearance");
  const appearanceFrom = useData((s) => s.user.settings[APPEARANCE_FROM_KEY]);
  const lastSession = useData((s) => s.user.lastSession) as LastSession | null;
  const lastSetup = useData((s) => s.user.settings[LAST_SETUP_KEY]);
  const problems = useContent((s) => s.problems);
  const [draft, setDraft] = useState<{
    base: string;
    behavior: EditorBehavior;
  } | null>(null);
  const behavior =
    draft && draft.base === activeEditor.id
      ? draft.behavior
      : activeEditor.data;
  // practice presets save the setup practised last
  const setup = decodeSetup(
    new URLSearchParams(
      typeof lastSetup === "string" ? lastSetup : (lastSession?.query ?? ""),
    ),
  );

  const blocks: Block[] = [
    {
      id: "editor",
      title: "editor behaviour",
      keywords:
        "editor behaviour indent dedent auto close brackets quotes suggestions mistakes strict free hints tab",
      node: (
        <div className="space-y-3">
          <p className="text-sm text-sub">
            editing <span className="text-text">{activeEditor.name}</span>
            {draft && draft.base === activeEditor.id
              ? " (changed: save it as a preset or overwrite yours below)"
              : ""}
          </p>
          <EditorBehaviorEditor
            value={behavior}
            onChange={(b) => setDraft({ base: activeEditor.id, behavior: b })}
          />
          <button
            type="button"
            className="rounded px-2 py-0.5 text-xs text-sub hover:bg-sub-alt hover:text-text"
            onClick={() => setDraft(null)}
          >
            discard changes
          </button>
        </div>
      ),
    },
    {
      id: "presets-editor",
      title: "editor presets",
      keywords:
        "presets editor behaviour leetcode vscode plain default export import rename duplicate delete",
      node: (
        <div className="space-y-2">
          <PresetManager kind="editor" current={behavior} />
          <p className="text-xs text-sub">
            use a preset now:{" "}
            <select
              className="rounded bg-sub-alt px-2 py-0.5 text-xs text-text"
              data-testid="active-editor"
              value={activeEditor.id}
              onChange={(e) => {
                useUi.setState({ activeEditor: e.target.value });
                setDraft(null);
              }}
            >
              <EditorOptions />
            </select>
          </p>
        </div>
      ),
    },
    {
      id: "theme",
      title: "theme",
      keywords:
        "theme themes colours colors palette dark light favourite random vscode monokai",
      node: <ThemePicker />,
    },
    {
      id: "appearance",
      title: "appearance",
      keywords:
        "appearance look layout monkeytype vscode font size line height ligatures line numbers minimap caret smooth focus mode live stats ghost opacity shape sounds click error volume syntax",
      node: <AppearanceEditor />,
    },
    {
      id: "presets-appearance",
      title: "appearance presets",
      keywords:
        "presets appearance look theme font monkeytype vscode default export import",
      node: (
        <div className="space-y-2">
          <PresetManager kind="appearance" current={appearance} />
          <p className="text-xs text-sub">
            switch to a preset:{" "}
            <select
              className="rounded bg-sub-alt px-2 py-0.5 text-xs text-text"
              data-testid="active-appearance"
              value={
                typeof appearanceFrom === "string" &&
                appearancePresets.some((p) => p.id === appearanceFrom)
                  ? appearanceFrom
                  : ""
              }
              onChange={(e) => {
                const p = appearancePresets.find(
                  (x) => x.id === e.target.value,
                );
                if (p) switchAppearance(p);
              }}
            >
              <option value="">(your current look)</option>
              {appearancePresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </p>
        </div>
      ),
    },
    {
      id: "presets-practice",
      title: "practice presets",
      keywords:
        "presets practice quick picks decks session filters default export import",
      node: <PresetManager kind="practice" current={{ setup }} />,
    },
    {
      id: "recipes",
      title: "recipes",
      keywords:
        "recipes daily warm-up deep dive interview steps multi-step session today estimate",
      node: (
        <RecipeEditor
          lastQuery={
            typeof lastSetup === "string"
              ? lastSetup
              : (lastSession?.query ?? "")
          }
        />
      ),
    },
    {
      id: "shortcuts",
      title: "shortcuts",
      keywords: "shortcuts keys keyboard bindings rebind",
      node: <ShortcutEditor />,
    },
    {
      id: "practice",
      title: "practice",
      keywords:
        "practice idle pause clock hesitation mastery mastered accuracy attempts threshold fade",
      node: <PracticeOptionsEditor />,
    },
    {
      id: "srs",
      title: "spaced repetition",
      keywords:
        "spaced repetition srs fsrs review retention interval due new cards per day rating again hard good easy bury suspend",
      node: <SrSettingsEditor />,
    },
    {
      id: "questions",
      title: "questions",
      keywords:
        "questions concepts new per day auto advance next weight type easy hard threshold seconds solve from blank rating",
      node: <QuestionSettingsEditor />,
    },
    {
      id: "drills",
      title: "drills",
      keywords:
        "drills syntax recall quote quotes style single double expected output result predict reveal",
      node: <DrillOptionsEditor />,
    },
    {
      id: "cloze",
      title: "fill in the blanks",
      keywords:
        "cloze fill in the blanks blank density strategies identifiers calls operators literals show length",
      node: <ModeDefaultsEditor section="cloze" />,
    },
    {
      id: "sprint",
      title: "sprints",
      keywords: "sprint sprints stream timed seconds items idioms length",
      node: <ModeDefaultsEditor section="sprint" />,
    },
    {
      id: "symbol-drill",
      title: "symbol drills",
      keywords:
        "symbol drill drills weak symbols brackets punctuation fragments templates length",
      node: <ModeDefaultsEditor section="drill" />,
    },
    {
      id: "data",
      title: "data",
      keywords: "data export import backup restore history merge replace json",
      node: <DataTransfer />,
    },
    {
      id: "content",
      title: "content",
      keywords:
        "content misses my misses inbox looked up drills process-misses note",
      node: <MissesEditor />,
    },
    {
      id: "problems",
      title: "content problems",
      keywords: "content problems errors snippets broken files",
      node:
        problems.length === 0 ? (
          <p className="text-sm text-sub" data-testid="no-problems">
            all content files are fine.
          </p>
        ) : (
          <ul
            className="space-y-1 font-code text-xs"
            data-testid="settings-problems"
          >
            {problems.map((p, i) => (
              <li key={i}>
                <span className="text-main">
                  content/{p.file}:{p.line}
                </span>{" "}
                {p.message}
              </li>
            ))}
          </ul>
        ),
    },
  ];
  const q = query.trim().toLowerCase();
  const shown = blocks.filter(
    (b) => !q || `${b.title} ${b.keywords}`.includes(q),
  );

  return (
    <section data-testid="page-settings" className="space-y-8 py-4">
      <div className="flex items-center gap-4">
        <h1 className="text-3xl text-text">settings</h1>
        <input
          className="ml-auto w-72 rounded bg-sub-alt px-3 py-1.5 text-sm text-text outline-none focus:ring-1 focus:ring-main"
          placeholder="search settings…"
          data-testid="settings-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {shown.map((b) => (
        <div key={b.id} data-settings-block={b.id} className="space-y-3">
          <h2 className="text-lg text-main">{b.title}</h2>
          {b.node}
        </div>
      ))}
      {shown.length === 0 && (
        <p className="text-sub">nothing matches “{query}”.</p>
      )}
    </section>
  );
}

function EditorOptions() {
  const presets = useData((s) => s.user.presets.editor) as {
    id: string;
    name: string;
  }[];
  return (
    <>
      <option value="leetcode">LeetCode</option>
      <option value="vscode">VS Code</option>
      <option value="plain">Plain</option>
      {presets.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </>
  );
}
