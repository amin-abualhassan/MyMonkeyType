/**
 * Token classification with Monaco's own token types (P2-1.2): the engine's
 * `classifyTokens` plus `monaco.editor.tokenize` for `python`, so each token's
 * type matches the syntax colours.
 */
import {
  classifyTokens,
  type ApiVocab,
  type MonacoTypes,
  type Token,
} from "../engine/tokens.ts";
import { monaco } from "./monaco-setup.ts";

export function monacoTypes(text: string): MonacoTypes {
  const lines = monaco.editor.tokenize(text, "python");
  return (line) =>
    (lines[line] ?? []).map((t) => ({ offset: t.offset, type: t.type }));
}

export function classifyWithMonaco(text: string, api?: ApiVocab): Token[] {
  return classifyTokens(text, {
    ...(api ? { api } : {}),
    monacoTypes: monacoTypes(text),
  });
}
