/**
 * Editor behaviour toggles (§6.1) and the three built-in presets (§5.4).
 * Pure data: Monaco options and the language configuration are derived in
 * monaco-options.ts and python-language.ts.
 */
import type { EngineProfile } from "../engine/evaluate.ts";

export type MistakeMode = "strict" | "free";
export type HintReveal = "token" | "line";

export type EditorBehavior = {
  // indentation
  autoIndentOnEnter: boolean;
  indentAfterColon: boolean;
  autoDedentKeywords: boolean;
  autoDedentAfterExit: boolean;
  backspaceIndent: boolean;
  tabInsertsSpaces: boolean;
  tabSize: number;
  // brackets and quotes
  autoCloseBrackets: boolean;
  autoCloseQuotes: boolean;
  typeOverClosing: boolean;
  autoSurround: boolean;
  // assistance
  suggestions: boolean;
  wordBasedSuggestions: boolean;
  bracketPairColors: boolean;
  matchBrackets: boolean;
  indentGuides: boolean;
  // mistakes
  mistakeMode: MistakeMode;
  errorSound: boolean;
  errorFlash: boolean;
  // hints
  hintReveals: HintReveal;
};

export type EditorPreset = {
  id: string;
  name: string;
  builtIn: boolean;
  behavior: EditorBehavior;
};

const VSCODE_LIKE: EditorBehavior = {
  autoIndentOnEnter: true,
  indentAfterColon: true,
  autoDedentKeywords: true,
  autoDedentAfterExit: true,
  backspaceIndent: true,
  tabInsertsSpaces: true,
  tabSize: 4,
  autoCloseBrackets: true,
  autoCloseQuotes: true,
  typeOverClosing: true,
  autoSurround: false,
  suggestions: false,
  wordBasedSuggestions: false,
  bracketPairColors: false,
  matchBrackets: true,
  indentGuides: false,
  mistakeMode: "strict",
  errorSound: false,
  errorFlash: true,
  hintReveals: "token",
};

export const BUILTIN_EDITOR_PRESETS: readonly EditorPreset[] = [
  {
    id: "leetcode",
    name: "LeetCode",
    builtIn: true,
    behavior: { ...VSCODE_LIKE },
  },
  {
    id: "vscode",
    name: "VS Code",
    builtIn: true,
    behavior: {
      ...VSCODE_LIKE,
      suggestions: true,
      wordBasedSuggestions: true,
      bracketPairColors: true,
      indentGuides: true,
    },
  },
  {
    id: "plain",
    name: "Plain",
    builtIn: true,
    behavior: {
      ...VSCODE_LIKE,
      autoIndentOnEnter: false,
      indentAfterColon: false,
      autoDedentKeywords: false,
      autoDedentAfterExit: false,
      backspaceIndent: false,
      autoCloseBrackets: false,
      autoCloseQuotes: false,
      typeOverClosing: false,
      matchBrackets: false,
    },
  },
];

export const DEFAULT_EDITOR_PRESET_ID = "leetcode";

export function builtinEditorPreset(id: string): EditorPreset {
  return (
    BUILTIN_EDITOR_PRESETS.find((p) => p.id === id) ??
    BUILTIN_EDITOR_PRESETS[0]!
  );
}

/** What the engine needs to know about the editor's automatic edits. */
export function engineProfile(b: EditorBehavior): EngineProfile {
  const closers =
    (b.autoCloseBrackets ? ")]}" : "") + (b.autoCloseQuotes ? "\"'" : "");
  return {
    closers,
    autoDedent: b.autoIndentOnEnter && b.autoDedentKeywords,
    tabSize: b.tabSize,
  };
}
