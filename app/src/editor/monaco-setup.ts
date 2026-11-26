/**
 * The one place Monaco is imported. Only the pieces the trainer needs are
 * loaded: no find widget, hover, F1 palette, multi-cursor actions, context
 * menu, folding, code lens or parameter hints exist in this build at all.
 * The editor worker is bundled locally (Vite `?worker`), nothing from a CDN.
 */
import * as monaco from "monaco-editor/editor/editor.api.js";
import "monaco-editor/editor/contrib/wordOperations/browser/wordOperations.js";
import "monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js";
import "monaco-editor/editor/contrib/suggest/browser/suggestController.js";
import { language as pythonMonarch } from "monaco-editor/languages/definitions/python/python.js";
import EditorWorker from "monaco-editor/editor/editor.worker?worker";
import type { EditorBehavior } from "./behavior.ts";
import {
  dedentOnTypeIndent,
  pythonLanguageRules,
  type IndentKind,
} from "./python-language.ts";

self.MonacoEnvironment = {
  getWorker: () => new EditorWorker(),
};

export { monaco };

const INDENT: Record<IndentKind, monaco.languages.IndentAction> = {
  none: monaco.languages.IndentAction.None,
  indent: monaco.languages.IndentAction.Indent,
  indentOutdent: monaco.languages.IndentAction.IndentOutdent,
  outdent: monaco.languages.IndentAction.Outdent,
};

let registered = false;
let rulesRegistration: monaco.IDisposable | null = null;
let rulesKey = "";

/** Registers Python (Monarch tokens only; rules come from applyPythonRules). */
export function ensurePythonLanguage(): void {
  if (registered) return;
  monaco.languages.register({ id: "python", extensions: [".py"] });
  monaco.languages.setMonarchTokensProvider("python", pythonMonarch);
  registered = true;
}

/** (Re)applies the VS Code Python rules for these behaviour toggles. */
export function applyPythonRules(b: EditorBehavior): void {
  ensurePythonLanguage();
  const r = pythonLanguageRules(b);
  const key = JSON.stringify(r, (_k, v: unknown) =>
    v instanceof RegExp ? v.source : v,
  );
  if (key === rulesKey) return;
  rulesRegistration?.dispose();
  rulesKey = key;
  rulesRegistration = monaco.languages.setLanguageConfiguration("python", {
    comments: r.comments,
    brackets: r.brackets,
    autoClosingPairs: r.autoClosingPairs,
    surroundingPairs: r.surroundingPairs,
    onEnterRules: r.onEnterRules.map((rule) => ({
      beforeText: rule.beforeText,
      ...(rule.afterText ? { afterText: rule.afterText } : {}),
      action: {
        indentAction: INDENT[rule.action.indent],
        ...(rule.action.appendText
          ? { appendText: rule.action.appendText }
          : {}),
      },
    })),
    folding: r.folding,
  });
}

/**
 * Dedent `else:`/`elif …:`/`except …:`/`finally:` when the ':' is typed, as
 * VS Code does with Pylance. Done synchronously on `onDidType` (Monaco's own
 * format-on-type runs async and is cancelled by the next keystroke, so a
 * quick Enter would leave the line indented). No undo stop: the dedent joins
 * the typing's undo group.
 */
export function installDedentOnType(
  editor: monaco.editor.IStandaloneCodeEditor,
  enabled: () => boolean,
): monaco.IDisposable {
  // onDidType exists on every code editor but is missing from the public typings
  const typed = editor as unknown as {
    onDidType(listener: (text: string) => void): monaco.IDisposable;
  };
  return typed.onDidType((text) => {
    if (!text.endsWith(":") || !enabled()) return;
    const model = editor.getModel();
    const pos = editor.getPosition();
    if (!model || !pos) return;
    const lines = model.getLinesContent();
    const indent = dedentOnTypeIndent(lines, pos.lineNumber - 1);
    const line = lines[pos.lineNumber - 1] ?? "";
    const current = line.length - line.trimStart().length;
    if (indent === null || indent === current) return;
    const shift = current - indent;
    editor.executeEdits(
      "mmt-dedent",
      [
        {
          range: new monaco.Range(
            pos.lineNumber,
            1,
            pos.lineNumber,
            current + 1,
          ),
          text: " ".repeat(indent),
        },
      ],
      [
        new monaco.Selection(
          pos.lineNumber,
          pos.column - shift,
          pos.lineNumber,
          pos.column - shift,
        ),
      ],
    );
  });
}

type TokenizationPart = {
  tokenization?: { forceTokenization(lineNumber: number): void };
};

/**
 * Monaco skips onEnter rules and auto-closing on lines its background
 * tokenizer hasn't reached yet (`isCheapToTokenize`), so fast typing right
 * after a change behaves like a plain editor. Tokenizing up to the cursor
 * after every change keeps the behaviour the same at any speed.
 * (`model.tokenization` exists at runtime but isn't in the public typings.)
 */
export function forceTokenization(
  model: monaco.editor.ITextModel,
  lineNumber: number,
): void {
  const line = Math.max(1, Math.min(lineNumber, model.getLineCount()));
  (model as unknown as TokenizationPart).tokenization?.forceTokenization(line);
}
