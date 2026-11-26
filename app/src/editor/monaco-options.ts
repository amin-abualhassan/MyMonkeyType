/** Monaco construction options derived from behaviour + appearance. */
import type { editor } from "monaco-editor/editor/editor.api.js";
import { fontStack } from "../theme/fonts.ts";
import type { EditorBehavior } from "./behavior.ts";
import { autoIndentLevel } from "./python-language.ts";

export type CaretStyle = "line" | "block" | "outline" | "underline";

export type EditorAppearance = {
  fontFamily: string;
  fontSize: number;
  /** line height in px */
  lineHeight: number;
  ligatures: boolean;
  lineNumbers: boolean;
  minimap: boolean;
  caretStyle: CaretStyle;
  smoothCaret: boolean;
  currentLineHighlight: boolean;
};

export const DEFAULT_APPEARANCE: EditorAppearance = {
  fontFamily: "Roboto Mono",
  fontSize: 20,
  lineHeight: 32,
  ligatures: false,
  lineNumbers: false,
  minimap: false,
  caretStyle: "line",
  smoothCaret: false,
  currentLineHighlight: true,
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
      vertical: "auto",
      horizontal: "auto",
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
    autoClosingOvertype: b.typeOverClosing ? "auto" : "never",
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
    cursorBlinking: "smooth",
    cursorSmoothCaretAnimation: a.smoothCaret ? "on" : "off",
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
