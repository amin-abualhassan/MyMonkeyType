/**
 * Dev-only harness (/harness.html): one Monaco editor with the app's Python
 * rules and options, driven by e2e tests through `window.__harness`.
 */
import {
  builtinEditorPreset,
  type EditorBehavior,
} from "../editor/behavior.ts";
import {
  DEFAULT_APPEARANCE,
  overlayOptions,
} from "../editor/monaco-options.ts";
import {
  applyPythonRules,
  forceTokenization,
  installDedentOnType,
  monaco,
} from "../editor/monaco-setup.ts";
import { applyMonacoTheme } from "../editor/theme.ts";
import { DEFAULT_PALETTE, getPalette } from "../theme/palette.ts";

applyMonacoTheme(getPalette(DEFAULT_PALETTE)!);
const host = document.getElementById("editor")!;
let editor: monaco.editor.IStandaloneCodeEditor | null = null;

const harness = {
  /** Recreates the editor with a built-in preset's behaviour (plus overrides). */
  use(
    presetId: string,
    overrides: Partial<EditorBehavior> = {},
    editorOptions: monaco.editor.IStandaloneEditorConstructionOptions = {},
  ): void {
    const b = { ...builtinEditorPreset(presetId).behavior, ...overrides };
    applyPythonRules(b);
    editor?.dispose();
    editor = monaco.editor.create(host, {
      ...overlayOptions(b, {
        ...DEFAULT_APPEARANCE,
        fontSize: 14,
        lineHeight: 20,
      }),
      ...editorOptions,
      value: "",
    });
    editor.getModel()!.setEOL(monaco.editor.EndOfLineSequence.LF);
    installDedentOnType(
      editor,
      () => b.autoIndentOnEnter && b.autoDedentKeywords,
    );
    editor.focus();
  },
  /** Sets the text; `|` marks the cursor. */
  set(textWithCursor: string): void {
    const i = textWithCursor.indexOf("|");
    const text = textWithCursor.replace("|", "");
    const model = editor!.getModel()!;
    model.setValue(text);
    model.setEOL(monaco.editor.EndOfLineSequence.LF);
    // as the session does after every change (see session.ts)
    forceTokenization(model, model.getLineCount());
    editor!.setPosition(model.getPositionAt(i < 0 ? text.length : i));
    editor!.focus();
  },
  /** The text with `|` at the cursor. */
  get(): string {
    const model = editor!.getModel()!;
    const at = model.getOffsetAt(editor!.getPosition()!);
    const text = model.getValue();
    return `${text.slice(0, at)}|${text.slice(at)}`;
  },
  suggestVisible(): boolean {
    return document.querySelector(".suggest-widget.visible") !== null;
  },
};

(window as unknown as { __harness: typeof harness }).__harness = harness;
harness.use("leetcode");
