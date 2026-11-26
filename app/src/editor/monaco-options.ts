/** Monaco construction options derived from behaviour + appearance. */
import type { editor } from "monaco-editor/editor/editor.api.js";
import { fontStack } from "../theme/fonts.ts";
import type { EditorBehavior } from "./behavior.ts";
import { autoIndentLevel } from "./python-language.ts";

export type CaretStyle = "line" | "block" | "outline" | "underline";
/** Monkeytype's smooth-caret speeds (§6.5) */
export type SmoothCaret = "off" | "fast" | "medium" | "slow";
export const SMOOTH_CARET_MS: Record<SmoothCaret, number> = {
  off: 0,
  fast: 85,
  medium: 100,
  slow: 150,
};

export type EditorAppearance = {
  fontFamily: string;
  fontSize: number;
  /** line height in px */
  lineHeight: number;
  ligatures: boolean;
  lineNumbers: boolean;
  minimap: boolean;
  caretStyle: CaretStyle;
  smoothCaret: SmoothCaret;
  currentLineHighlight: boolean;
  /**
   * Keep the typing line this far down the editor (0..1), gliding to follow
   * it (the Monkeytype look); null = scroll only when the caret leaves the
   * view (VS Code).
   */
  scrollAnchor: number | null;
  /** typed characters fade in briefly (off by default) */
  typedFadeIn: boolean;
  /** scrollbars (VS Code look); the Monkeytype look has none, they flash in while it glides */
  scrollbars: boolean;
};

export const DEFAULT_APPEARANCE: EditorAppearance = {
  fontFamily: "Roboto Mono",
  fontSize: 20,
  lineHeight: 32,
  ligatures: false,
  lineNumbers: false,
  minimap: false,
  caretStyle: "line",
  smoothCaret: "fast",
  currentLineHighlight: true,
  scrollAnchor: 0.33,
  typedFadeIn: false,
  scrollbars: false,
};

const CURSOR_STYLE: Record<
  CaretStyle,
  editor.IStandaloneEditorConstructionOptions["cursorStyle"]
> = {
  line: "line",
  block: "block",
  outline: "block-outline",
  underline: "underline",
};

/** Options both editors share: anything that affects where glyphs land. */
export function layoutOptions(
  a: EditorAppearance,
): editor.IStandaloneEditorConstructionOptions {
  return {
    language: "python",
    theme: "mmt",
    automaticLayout: true,
    fontFamily: fontStack(a.fontFamily),
    fontSize: a.fontSize,
    lineHeight: a.lineHeight,
    letterSpacing: 0,
    fontLigatures: a.ligatures,
    fontWeight: "normal",
    lineNumbers: a.lineNumbers ? "on" : "off",
    lineNumbersMinChars: 3,
    lineDecorationsWidth: 12,
    glyphMargin: false,
    folding: false,
    minimap: { enabled: a.minimap },
    wordWrap: "off",
    // both editors: the overlay can scroll a screen past its last line, so
    // the ghost below the cursor can be read (and both share one layout)
    scrollBeyondLastLine: true,
    scrollBeyondLastColumn: 5,
    smoothScrolling: false,
    padding: { top: 12, bottom: 12 },
    scrollbar: {
      vertical: a.scrollbars ? "auto" : "hidden",
      horizontal: a.scrollbars ? "auto" : "hidden",
      useShadows: false,
      verticalScrollbarSize: 10,
      horizontalScrollbarSize: 10,
      alwaysConsumeMouseWheel: false,
    },
    overviewRulerLanes: 0,
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,
    renderWhitespace: "none",
    renderControlCharacters: false,
    renderValidationDecorations: "off",
    unicodeHighlight: {
      ambiguousCharacters: false,
      invisibleCharacters: false,
      nonBasicASCII: false,
    },
    stickyScroll: { enabled: false },
    accessibilitySupport: "off",
    tabSize: 4,
    insertSpaces: true,
    detectIndentation: false,
  };
}

/** The editor you type in. Every feature not listed here doesn't exist (monaco-setup.ts). */
export function overlayOptions(
  b: EditorBehavior,
  a: EditorAppearance,
): editor.IStandaloneEditorConstructionOptions {
  return {
    ...layoutOptions(a),
    tabSize: b.tabSize,
    insertSpaces: b.tabInsertsSpaces,
    autoIndent: autoIndentLevel(b),
    useTabStops: b.backspaceIndent,
    autoClosingBrackets: b.autoCloseBrackets ? "languageDefined" : "never",
    autoClosingQuotes: b.autoCloseQuotes ? "languageDefined" : "never",
    // "always", not VS Code's "auto": a strict-mode revert turns an
    // auto-inserted closer into a plain one, and "auto" would then insert a
    // second "]" when the right key is typed (found in the real-Chrome run)
    autoClosingOvertype: b.typeOverClosing ? "always" : "never",
    autoClosingDelete:
      b.autoCloseBrackets || b.autoCloseQuotes ? "auto" : "never",
    autoSurround: b.autoSurround ? "languageDefined" : "never",
    trimAutoWhitespace: true,
    // assistance
    quickSuggestions: b.suggestions
      ? { other: true, comments: false, strings: false }
      : false,
    suggestOnTriggerCharacters: b.suggestions,
    wordBasedSuggestions:
      b.suggestions && b.wordBasedSuggestions ? "currentDocument" : "off",
    acceptSuggestionOnEnter: "off",
    tabCompletion: "off",
    snippetSuggestions: "none",
    inlineSuggest: { enabled: false },
    matchBrackets: b.matchBrackets ? "always" : "never",
    bracketPairColorization: { enabled: b.bracketPairColors },
    guides: {
      indentation: b.indentGuides,
      bracketPairs: false,
      highlightActiveIndentation: false,
    },
    // switched off for cheating and noise (§4.4)
    contextmenu: false,
    hover: { enabled: "off" },
    parameterHints: { enabled: false },
    codeLens: false,
    links: false,
    colorDecorators: false,
    lightbulb: { enabled: "off" as editor.ShowLightbulbIconMode },
    dragAndDrop: false,
    dropIntoEditor: { enabled: false },
    pasteAs: { enabled: false },
    multiCursorLimit: 1,
    columnSelection: false,
    emptySelectionClipboard: false,
    selectionClipboard: false,
    occurrencesHighlight: "off",
    selectionHighlight: false,
    // look
    renderLineHighlight: a.currentLineHighlight ? "line" : "none",
    cursorStyle: CURSOR_STYLE[a.caretStyle],
    // blinking is ours: never while typing, Monkeytype's blink after 1 s idle
    cursorBlinking: "solid",
    cursorSmoothCaretAnimation: a.smoothCaret === "off" ? "off" : "on",
    smoothScrolling: true,
    // the session keeps the typing line in place; Monaco only reveals a caret that left the view
    cursorSurroundingLines: 0,
    fixedOverflowWidgets: true,
  };
}

/** The read-only ghost editor underneath (option 1). */
export function underlayOptions(
  a: EditorAppearance,
): editor.IStandaloneEditorConstructionOptions {
  return {
    ...layoutOptions(a),
    readOnly: true,
    domReadOnly: true,
    renderLineHighlight: "none",
    matchBrackets: "never",
    occurrencesHighlight: "off",
    selectionHighlight: false,
    contextmenu: false,
    hover: { enabled: "off" },
    links: false,
    guides: { indentation: false },
  };
}
