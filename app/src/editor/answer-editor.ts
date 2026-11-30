/**
 * The editor you write a code answer in (question track S4: write, fix,
 * solve from blank). An ordinary Monaco editor with the user's editor preset
 * (auto-indent, closers, dedent on `else:` …) and none of the typing track's
 * machinery: no target, no ghost text, no per-keystroke error marks, no
 * suggestions. A read-only prefix (a solution's signature) can sit above
 * the text you write; edits that touch it are undone.
 */
import type { EditorBehavior } from "./behavior.ts";
import {
  applyPythonRules,
  forceTokenization,
  installDedentOnType,
  monaco,
} from "./monaco-setup.ts";
import { overlayOptions, type EditorAppearance } from "./monaco-options.ts";

export type AnswerEditorOptions = {
  /** what the editor starts with (a fix question's buggy code; "" for write) */
  value: string;
  /** read-only lines above the answer (solve from blank: the prefill) */
  prefix?: string;
  behavior: EditorBehavior;
  appearance: EditorAppearance;
  /** the first change made by you (time to first input) */
  onFirstInput?: () => void;
  onChange?: (value: string) => void;
  /** Ctrl+Enter is the page's submit; Monaco must not insert a line for it */
  onSubmit?: () => void;
};

export class AnswerEditor {
  readonly editor: monaco.editor.IStandaloneCodeEditor;
  private readonly model: monaco.editor.ITextModel;
  private readonly prefixLines: number;
  private readonly disposables: (() => void)[] = [];
  private touched = false;
  private reverting = false;

  constructor(host: HTMLElement, opts: AnswerEditorOptions) {
    // suggestions are never offered in an answer (S4: no ghost text)
    const behavior = {
      ...opts.behavior,
      suggestions: false,
      wordBasedSuggestions: false,
    };
    applyPythonRules(behavior);
    const prefix = opts.prefix ? `${opts.prefix}\n` : "";
    this.prefixLines = opts.prefix ? opts.prefix.split("\n").length : 0;
    this.editor = monaco.editor.create(host, {
      ...overlayOptions(behavior, opts.appearance),
      value: prefix + opts.value,
      scrollBeyondLastLine: false,
      cursorBlinking: "smooth",
      // the page's own submit, hint and reveal keys reach the app
      contextmenu: false,
      ariaLabel: "answer editor",
    });
    this.model = this.editor.getModel()!;
    this.model.setEOL(monaco.editor.EndOfLineSequence.LF);
    this.model.updateOptions({
      tabSize: behavior.tabSize,
      insertSpaces: behavior.tabInsertsSpaces,
    });
    const sub = (d: monaco.IDisposable) =>
      this.disposables.push(() => d.dispose());
    sub(
      installDedentOnType(
        this.editor,
        () => behavior.autoIndentOnEnter && behavior.autoDedentKeywords,
      ),
    );
    if (this.prefixLines) {
      const deco = this.editor.createDecorationsCollection([
        {
          range: new monaco.Range(1, 1, this.prefixLines, 1),
          options: {
            isWholeLine: true,
            className: "mmt-answer-locked",
            inlineClassName: "mmt-answer-locked-text",
          },
        },
      ]);
      this.disposables.push(() => deco.clear());
    }
    sub(
      this.model.onDidChangeContent((e) => {
        if (this.reverting) return;
        // the read-only prefix: an edit inside it is undone
        if (
          this.prefixLines &&
          e.changes.some((c) => c.range.startLineNumber <= this.prefixLines)
        ) {
          this.reverting = true;
          queueMicrotask(() => {
            this.editor.trigger("mmt", "undo", null);
            this.reverting = false;
          });
          return;
        }
        forceTokenization(
          this.model,
          this.editor.getPosition()?.lineNumber ?? 1,
        );
        if (!this.touched) {
          this.touched = true;
          opts.onFirstInput?.();
        }
        opts.onChange?.(this.getValue());
      }),
    );
    this.editor.addCommand(monaco.KeyCode.F1, () => undefined);
    this.editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
      opts.onSubmit?.(),
    );
    const end = this.model.getLineCount();
    this.editor.setPosition({
      lineNumber: end,
      column: this.model.getLineMaxColumn(end),
    });
    forceTokenization(this.model, end);
  }

  /** Your answer (without the read-only prefix). */
  getValue(): string {
    const lines = this.model.getLinesContent();
    return lines.slice(this.prefixLines).join("\n");
  }

  setValue(value: string): void {
    const prefix = this.prefixLines
      ? this.model.getLinesContent().slice(0, this.prefixLines).join("\n") +
        "\n"
      : "";
    this.reverting = true;
    this.model.setValue(prefix + value);
    this.reverting = false;
  }

  setReadOnly(readOnly: boolean): void {
    this.editor.updateOptions({ readOnly, domReadOnly: readOnly });
  }

  focus(): void {
    this.editor.focus();
  }

  dispose(): void {
    for (const d of this.disposables.splice(0)) d();
    this.editor.dispose();
  }
}
