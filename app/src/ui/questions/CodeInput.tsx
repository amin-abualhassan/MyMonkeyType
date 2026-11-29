/**
 * The code editor of write / fix questions and solve from blank (S4): Monaco
 * with the user's editor preset, no ghost text, no per-keystroke marks.
 * Ctrl+Enter submits. The editor grows with the code (6 to 22 lines).
 */
import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { AnswerEditor } from "../../editor/answer-editor.ts";
import type { EditorBehavior } from "../../editor/behavior.ts";
import type { EditorAppearance } from "../../editor/monaco-options.ts";
import { devHandle } from "../../dev/handle.ts";

export type CodeInputHandle = {
  value: () => string;
  setValue: (v: string) => void;
  focus: () => void;
};

export function CodeInput({
  initial,
  prefix,
  behavior,
  appearance,
  readOnly,
  autoFocus,
  onFirstInput,
  onChange,
  onSubmit,
  handle,
}: {
  initial: string;
  prefix?: string;
  behavior: EditorBehavior;
  appearance: EditorAppearance;
  readOnly: boolean;
  autoFocus: boolean;
  onFirstInput: () => void;
  onChange?: (v: string) => void;
  onSubmit: () => void;
  handle: Ref<CodeInputHandle>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const ed = useRef<AnswerEditor | null>(null);
  const [lines, setLines] = useState(
    Math.max(
      1,
      (prefix ? prefix.split("\n").length : 0) + initial.split("\n").length,
    ),
  );
  const first = useEffectEvent(() => onFirstInput());
  const submit = useEffectEvent(() => onSubmit());
  const changed = useEffectEvent((v: string) => onChange?.(v));

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const editor = new AnswerEditor(el, {
      value: initial,
      ...(prefix ? { prefix } : {}),
      behavior,
      appearance: { ...appearance, scrollAnchor: null, lineNumbers: true },
      onFirstInput: () => first(),
      onChange: (v) => {
        setLines(
          (prefix ? prefix.split("\n").length : 0) + v.split("\n").length,
        );
        changed(v);
      },
      onSubmit: () => submit(),
    });
    ed.current = editor;
    devHandle.answerEditor = editor;
    if (autoFocus) editor.focus();
    return () => {
      if (devHandle.answerEditor === editor) devHandle.answerEditor = null;
      editor.dispose();
      ed.current = null;
    };
    // the editor is built once per question (the key of this component)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- built once; later prop changes are handled below
  }, []);

  useEffect(() => {
    ed.current?.setReadOnly(readOnly);
  }, [readOnly]);

  useImperativeHandle(handle, () => ({
    value: () => ed.current?.getValue() ?? "",
    setValue: (v) => ed.current?.setValue(v),
    focus: () => ed.current?.focus(),
  }));

  const rows = Math.max(6, Math.min(22, lines + 1));
  return (
    <div
      ref={host}
      data-testid="q-code"
      className="w-full overflow-hidden rounded bg-bg/40"
      style={{ height: rows * appearance.lineHeight + 24 }}
    />
  );
}
