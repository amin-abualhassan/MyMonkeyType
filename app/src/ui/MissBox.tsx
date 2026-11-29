/**
 * "Note a miss" (Phase 2.5, D5): a small box, never a blocking dialog, that
 * appends what you had to look up to content/_inbox/misses.md. The context
 * (the unit you were on) is filled in and can be changed.
 */
import { useEffect, useRef, useState } from "react";
import { api } from "../data/api.ts";
import { useUi } from "./app-state.ts";

export function MissBox() {
  const box = useUi((s) => s.missBox);
  if (!box) return null;
  return <MissBoxBody key={box.context} context={box.context} />;
}

function MissBoxBody({ context: initial }: { context: string }) {
  const [text, setText] = useState("");
  const [context, setContext] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );
  const [error, setError] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => input.current?.focus(), []);
  const close = () => useUi.setState({ missBox: null });
  const save = async () => {
    if (!text.trim() || state === "saving") return;
    setState("saving");
    try {
      await api.addMiss(text, context.trim());
      setState("saved");
      setText("");
      setTimeout(close, 700);
    } catch (e) {
      setError((e as Error).message);
      setState("error");
    }
  };
  return (
    <div
      role="region"
      aria-label="note a miss"
      data-testid="miss-box"
      className="fixed bottom-6 right-6 z-50 w-[min(420px,calc(100vw-3rem))] space-y-2 rounded-lg bg-sub-alt p-4 shadow-2xl ring-1 ring-sub"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          close();
        }
        if (e.key === "Enter" && (e.ctrlKey || !e.shiftKey)) {
          e.preventDefault();
          void save();
        }
      }}
    >
      <label className="block space-y-1 text-sm text-text">
        <span>what did you have to look up?</span>
        <textarea
          ref={input}
          data-testid="miss-text"
          rows={2}
          className="w-full resize-none rounded bg-bg px-2 py-1 font-code text-xs text-text outline-none focus:ring-1 focus:ring-main"
          placeholder="e.g. how to pop from the left of a deque"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <label className="flex items-center gap-2 text-xs text-sub">
        <span>context</span>
        <input
          data-testid="miss-context"
          className="flex-1 rounded bg-bg px-2 py-0.5 font-code text-xs text-text outline-none focus:ring-1 focus:ring-main"
          placeholder="(optional) the snippet you were on"
          value={context}
          onChange={(e) => setContext(e.target.value.replace(/\s/g, ""))}
        />
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="miss-save"
          disabled={!text.trim() || state === "saving"}
          className="rounded bg-main px-3 py-1 text-xs text-bg disabled:opacity-40"
          onClick={() => void save()}
        >
          note it (enter)
        </button>
        <button
          type="button"
          className="text-xs text-sub hover:text-text"
          onClick={close}
        >
          close (esc)
        </button>
        <span className="ml-auto text-xs text-sub" data-testid="miss-state">
          {state === "saved"
            ? "noted — /process-misses turns it into drills"
            : state === "error"
              ? `not saved: ${error}`
              : ""}
        </span>
      </div>
    </div>
  );
}
