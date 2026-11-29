import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { PracticeSetup, SessionSettings } from "../content/filters.ts";
import { decodeSetup, withSetup } from "../content/setup-url.ts";
import { useContent } from "../content/store.ts";
import type { LastSession } from "./practice/run-actions.ts";
import {
  chunkQuery,
  requestStart,
  restartSnippet,
  resumeRun,
  skipSnippet,
} from "./practice/run-actions.ts";
import { useData } from "../data/store.ts";
import { openMissBox, usePresets, usePresetStore, useUi } from "./app-state.ts";
import { DRILL_PICKS } from "./practice/drill-actions.ts";
import { useDrillPick } from "./practice/DrillQuickPicks.tsx";
import { useDrillProgress } from "./practice/drill-progress.ts";
import {
  QUESTION_PICKS,
  conceptQuery,
  runQuestionPick,
  useQuestionTopics,
} from "./questions/QuestionQuickPicks.tsx";
import { useConcepts } from "./questions/concept-cards.ts";
import { activeSession } from "./practice/active-session.ts";
import type { AppearanceData } from "../presets/presets.ts";
import { MONOSPACE_FONTS } from "../theme/fonts.ts";
import { ALL_THEMES, themeLabel } from "../theme/palette.ts";
import {
  pickRandomTheme,
  setAppearance,
  switchAppearance,
  useCurrentAppearance,
  useFavoriteThemes,
} from "./appearance.ts";
import { fuzzyFilter } from "./fuzzy.ts";
import { worstLines } from "../practice/worst-lines.ts";
import { beginRecipe } from "./practice/recipe-actions.ts";
import { MODE_LABELS } from "./practice/ModeSettings.tsx";
import {
  defaultRecipe,
  latestWorstLinesQuery,
} from "./practice/quick-actions.ts";
import type { PracticeMode } from "../data/schema.ts";
import { NAV_ITEMS, ROUTES } from "./routes.ts";

type Command = {
  id: string;
  group: string;
  label: string;
  run: () => void;
  /** a theme shown while this command is selected */
  preview?: string;
};

const onOff = (b: boolean | undefined) => (b ? "on" : "off");

/** Ctrl+Shift+P: fuzzy search over everything you can switch or jump to (§6.4). */
export function CommandPalette() {
  const open = useUi((s) => s.paletteOpen);
  if (!open) return null;
  return <PaletteBody />;
}

function PaletteBody() {
  const navigate = useNavigate();
  const location = useLocation();
  const snippets = useContent((s) => s.snippets);
  const editor = usePresets("editor");
  const appearance = usePresets("appearance");
  const practice = usePresets("practice");
  const recipes = usePresets("recipe");
  const presetStore = usePresetStore();
  const fileRecipes = useContent((s) => s.recipes);
  const lastSession = useData((s) => s.user.lastSession) as LastSession | null;
  const look = useCurrentAppearance();
  const favs = useFavoriteThemes();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const drillPick = useDrillPick();
  const drillProgress = useDrillProgress();
  const questionTopics = useQuestionTopics();
  const concepts = useConcepts();

  const close = () => useUi.setState({ paletteOpen: false });
  const commands = useMemo<Command[]>(() => {
    const onPractice = location.pathname === ROUTES.practice;
    const setup = decodeSetup(
      new URLSearchParams(onPractice ? location.search : ""),
    );
    const goSetup = (next: PracticeSetup, restart = true) => {
      const q = withSetup(
        new URLSearchParams(onPractice ? location.search : ""),
        next,
      );
      void navigate(`${ROUTES.practice}?${q.toString()}`);
      if (restart) restartSnippet();
    };
    const session = <K extends keyof SessionSettings>(
      key: K,
      value: SessionSettings[K],
    ) => goSetup({ ...setup, session: { ...setup.session, [key]: value } });
    const list: Command[] = [
      ...NAV_ITEMS.map((n) => ({
        id: `go-${n.route}`,
        group: "go to",
        label: `Go to ${n.label}`,
        run: () => void navigate(ROUTES[n.route]),
      })),
      {
        id: "open-setup",
        group: "practice",
        label: "Open practice setup",
        run: () => {
          if (!onPractice) void navigate(ROUTES.practice);
          useUi.setState({ drawerOpen: true });
        },
      },
      {
        id: "restart",
        group: "practice",
        label: "Restart snippet",
        run: restartSnippet,
      },
      {
        id: "skip",
        group: "practice",
        label: "Skip to next snippet",
        run: skipSnippet,
      },
      {
        id: "hint",
        group: "practice",
        label: "Hint",
        run: () => activeSession()?.hint(),
      },
      ...practice.map((p) => ({
        id: `practice-${p.id}`,
        group: "practice preset",
        label: `Practise: ${p.name}`,
        run: () => {
          if (p.data.continueLast && lastSession && !lastSession.run.finished) {
            void navigate(`${ROUTES.practice}?${lastSession.query}`);
            resumeRun(lastSession);
          } else {
            const q = withSetup(new URLSearchParams(), p.data.setup);
            requestStart(q.toString());
            void navigate(`${ROUTES.practice}?${q.toString()}`);
          }
        },
      })),
      // P2-7: the practice modes, on the current setup (a new session)
      ...(Object.keys(MODE_LABELS) as PracticeMode[]).map((m) => ({
        id: `pmode-${m}`,
        group: "practice mode",
        label: `Practice mode: ${MODE_LABELS[m]}`,
        run: () => {
          const q = withSetup(new URLSearchParams(), {
            ...setup,
            session: {
              ...setup.session,
              practiceMode: m === "normal" ? undefined : m,
            },
          }).toString();
          requestStart(q);
          void navigate(`${ROUTES.practice}?${q}`);
        },
      })),
      {
        id: "start-today",
        group: "recipe",
        label: "Start today (default recipe)",
        run: () => {
          beginRecipe(defaultRecipe(presetStore, fileRecipes ?? []), null);
          void navigate(ROUTES.practice);
        },
      },
      {
        id: "worst-latest",
        group: "practice",
        label: "Practise worst lines of the last snippet",
        run: () => {
          const q = latestWorstLinesQuery(
            snippets,
            useData.getState().attempts,
          );
          if (!q) return;
          requestStart(q);
          void navigate(`${ROUTES.practice}?${q}`);
        },
      },
      // question track (S7): its quick picks, every topic, every concept
      ...QUESTION_PICKS.map((p) => ({
        id: `question-${p.id}`,
        group: "questions",
        label: p.label,
        run: () => {
          if (runQuestionPick(p.id)) void navigate(ROUTES.practice);
        },
      })),
      ...questionTopics.map((t) => ({
        id: `question-topic-${t}`,
        group: "questions",
        label: `Questions by topic: ${t}`,
        run: () => {
          if (runQuestionPick("topic", t)) void navigate(ROUTES.practice);
        },
      })),
      ...concepts.map((c) => ({
        id: `concept-${c.id}`,
        group: "concept",
        label: `Practise concept: ${c.title}`,
        run: () => {
          requestStart(conceptQuery(c.id));
          void navigate(ROUTES.practice);
        },
      })),
      // Phase 2.5: the drill quick picks, every drill set, note a miss
      ...DRILL_PICKS.map((p) => ({
        id: `drill-${p.id}`,
        group: "drills",
        label: `Drills: ${p.label}`,
        run: () => {
          if (drillPick(p.id)) void navigate(ROUTES.practice);
        },
      })),
      ...drillProgress.sets.map((set) => ({
        id: `drill-set-${set.id}`,
        group: "drills",
        label: `Drill set: ${set.title}`,
        run: () => {
          if (drillPick("drill-set", set.id)) void navigate(ROUTES.practice);
        },
      })),
      {
        id: "note-miss",
        group: "drills",
        label: "Note a miss (what did you have to look up?)",
        run: () => openMissBox(null),
      },
      {
        id: "reveal-answer",
        group: "practice",
        label: "Reveal the answer (rated Again)",
        run: () => activeSession()?.reveal(),
      },
      // P2-6: start a recipe (its first interstitial on the practice page)
      ...recipes.map((p) => ({
        id: `recipe-${p.id}`,
        group: "recipe",
        label: `Start recipe: ${p.name}`,
        run: () => {
          beginRecipe(p, null);
          void navigate(ROUTES.practice);
        },
      })),
      ...editor.map((p) => ({
        id: `editor-${p.id}`,
        group: "editor preset",
        label: `Editor preset: ${p.name}`,
        run: () => {
          useUi.setState({ activeEditor: p.id });
          if (setup.session.editorPreset !== "current")
            session("editorPreset", "current");
        },
      })),
      ...appearance.map((p) => ({
        id: `appearance-${p.id}`,
        group: "appearance preset",
        label: `Appearance: ${p.name}`,
        run: () => switchAppearance(p),
      })),
      ...ALL_THEMES.map((t) => ({
        id: `theme-${t.name}`,
        group: favs.includes(t.name) ? "theme ★" : "theme",
        label: `Theme: ${themeLabel(t.name)}`,
        run: () => setAppearance({ theme: t.name }),
        preview: t.name,
      })),
      {
        id: "theme-random",
        group: "theme",
        label: "Random theme",
        run: () =>
          setAppearance({ theme: pickRandomTheme(look.theme, favs, false) }),
      },
      ...MONOSPACE_FONTS.map((f) => ({
        id: `font-${f.family}`,
        group: "font",
        label: `Font: ${f.family}`,
        run: () => setAppearance({ fontFamily: f.family }),
      })),
      ...(["monkeytype", "vscode"] as const).map((l) => ({
        id: `layout-${l}`,
        group: "look",
        label: `Layout: ${l === "vscode" ? "VS Code" : "Monkeytype"}`,
        run: () => setAppearance({ layout: l }),
      })),
      ...(["line", "block", "outline", "underline"] as const).map((c) => ({
        id: `caret-${c}`,
        group: "look",
        label: `Caret: ${c}`,
        run: () => setAppearance({ caretStyle: c }),
      })),
      ...(["off", "fast", "medium", "slow"] as const).map((c) => ({
        id: `smooth-caret-${c}`,
        group: "look",
        label: `Smooth caret: ${c}`,
        run: () => setAppearance({ smoothCaret: c }),
      })),
      ...(["palette", "vscode", "off"] as const).map((x) => ({
        id: `syntax-${x}`,
        group: "look",
        label: `Syntax colours: ${x === "palette" ? "from the theme" : x === "vscode" ? "VS Code" : "off"}`,
        run: () => setAppearance({ syntax: x }),
      })),
      ...(
        [
          ["focusMode", "focus mode"],
          ["liveStats", "live stats"],
          ["lineNumbers", "line numbers"],
          ["typedFadeIn", "typed characters fade in"],
          ["showShape", "shape of hidden code"],
        ] as const
      ).map(([key, name]) => ({
        id: `toggle-${key}`,
        group: "toggle",
        label: `Toggle ${name} (now ${onOff(look[key])})`,
        run: () =>
          setAppearance({ [key]: !look[key] } as Partial<AppearanceData>),
      })),
      {
        id: "mode-strict",
        group: "mistakes",
        label: "Mistake mode: strict",
        run: () => session("mistakeMode", "strict"),
      },
      {
        id: "mode-free",
        group: "mistakes",
        label: "Mistake mode: free",
        run: () => session("mistakeMode", "free"),
      },
      {
        id: "fade-auto",
        group: "fade",
        label: "Fade: auto",
        run: () => session("fade", "auto"),
      },
      ...([0, 1, 2, 3] as const).map((l) => ({
        id: `fade-${l}`,
        group: "fade",
        label: `Fade: level ${l}`,
        run: () => session("fade", l),
      })),
      {
        id: "toggle-prefill",
        group: "toggle",
        label: `Toggle prefill (now ${setup.session.prefill ? "on" : "off"})`,
        run: () => session("prefill", !setup.session.prefill),
      },
      {
        id: "toggle-prompt",
        group: "toggle",
        label: `Toggle prompt panel (now ${setup.session.promptPanel ? "on" : "off"})`,
        run: () => session("promptPanel", !setup.session.promptPanel),
      },
      ...(["before", "after", "off"] as const).map((n) => ({
        id: `notes-${n}`,
        group: "toggle",
        label: `Notes: ${n === "off" ? "don't show" : `show ${n}`}`,
        run: () => session("notes", n),
      })),
      // P2-2: a chunk of the snippet's worst lines, until 3 clean in a row
      ...snippets.map((s) => ({
        id: `worst-${s.id}`,
        group: "snippet",
        label: `Practise worst lines of ${s.title}`,
        run: () => {
          const mine = useData
            .getState()
            .attempts.filter((a) => a.snippetId === s.id);
          const w = worstLines(s, mine, { now: Date.now() });
          const q = chunkQuery(s.id, w.first, w.last);
          requestStart(q);
          void navigate(`${ROUTES.practice}?${q}`);
        },
      })),
      ...snippets.map((s) => ({
        id: `snippet-${s.id}`,
        group: "snippet",
        label: `Practise snippet: ${s.title}`,
        run: () =>
          void navigate(
            `${ROUTES.practice}?snippet=${encodeURIComponent(s.id)}`,
          ),
      })),
    ];
    return list;
  }, [
    location,
    navigate,
    snippets,
    editor,
    appearance,
    practice,
    recipes,
    presetStore,
    fileRecipes,
    lastSession,
    look,
    favs,
    drillPick,
    drillProgress,
    questionTopics,
    concepts,
  ]);

  const shown = useMemo(
    () => fuzzyFilter(query, commands, (c) => c.label).slice(0, 50),
    [query, commands],
  );
  // theme commands preview while selected; closing the palette ends the preview
  const previewing = shown[cursor]?.preview ?? null;
  useEffect(() => {
    useUi.setState({ previewTheme: previewing });
  }, [previewing]);
  useEffect(() => () => useUi.setState({ previewTheme: null }), []);

  const pick = (c: Command | undefined) => {
    if (!c) return;
    close();
    c.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center bg-bg/60 pt-[12vh]"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
      data-testid="command-palette"
    >
      <div className="h-fit w-[min(640px,92vw)] overflow-hidden rounded-lg bg-sub-alt shadow-2xl">
        <input
          autoFocus
          data-testid="palette-input"
          className="w-full bg-transparent px-4 py-3 text-text outline-none placeholder:text-sub"
          placeholder="type a command, preset, theme or snippet…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) => Math.min(shown.length - 1, c + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) => Math.max(0, c - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(shown[cursor]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              close();
            }
          }}
        />
        <ul className="max-h-[50vh] overflow-y-auto pb-2" role="listbox">
          {shown.map((c, i) => (
            <li
              key={c.id}
              role="option"
              aria-selected={i === cursor}
              data-command={c.id}
              onMouseEnter={() => setCursor(i)}
              onClick={() => pick(c)}
              className={`flex cursor-pointer justify-between px-4 py-1.5 text-sm ${i === cursor ? "bg-bg text-main" : "text-text"}`}
            >
              <span>{c.label}</span>
              <span className="text-xs text-sub">{c.group}</span>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-4 py-2 text-sm text-sub">no match</li>
          )}
        </ul>
      </div>
    </div>
  );
}
