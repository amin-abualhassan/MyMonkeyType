// Monaco ships no type declarations for its per-language Monarch modules.
declare module "monaco-editor/languages/definitions/python/python.js" {
  import type { languages } from "monaco-editor/editor/editor.api.js";
  export const conf: languages.LanguageConfiguration;
  export const language: languages.IMonarchLanguage;
}

// Side-effect-only editor contributions.
declare module "monaco-editor/editor/contrib/*";

// Where Monaco looks for its worker factory (set in editor/monaco-setup.ts).
interface Window {
  MonacoEnvironment?: { getWorker(workerId: string, label: string): Worker };
}
