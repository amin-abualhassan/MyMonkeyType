/**
 * Settings → content → my misses (Phase 2.5, D5): the entries of
 * content/_inbox/misses.md, newest first, each deletable. `/process-misses`
 * in Claude Code turns the unprocessed ones into drills.
 */
import { useCallback, useEffect, useState } from "react";
import { api } from "../../data/api.ts";
import type { MissEntry } from "../../data/misses.ts";
import { openMissBox, useUi } from "../app-state.ts";

export function MissesEditor() {
  const [entries, setEntries] = useState<MissEntry[] | null>(null);
  const [error, setError] = useState("");
  const boxOpen = useUi((s) => s.missBox !== null);
  const load = useCallback(() => {
    api
      .getMisses()
      .then((r) => {
        setEntries(r.entries);
        setError("");
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  // reload when the box closes (a miss may have been added)
  useEffect(() => {
    if (!boxOpen) load();
  }, [boxOpen, load]);
  const remove = async (id: string) => {
    try {
      await api.deleteMiss(id);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const open = (entries ?? []).filter((e) => !e.processed).length;
  return (
    <div className="space-y-2" data-testid="misses-editor">
      <p className="text-xs text-sub">
        things you had to look up (content/_inbox/misses.md).{" "}
        {entries && `${open} not yet turned into drills; `}
        tell Claude Code <span className="font-code">/process-misses</span> to
        turn them into drills.
      </p>
      <button
        type="button"
        className="rounded bg-sub-alt px-2 py-1 text-xs text-text hover:bg-main hover:text-bg"
        data-testid="misses-add"
        onClick={() => openMissBox(null)}
      >
        note a miss
      </button>
      {error && <p className="text-xs text-error">{error}</p>}
      {entries && entries.length === 0 && (
        <p className="text-xs text-sub" data-testid="misses-empty">
          no misses noted.
        </p>
      )}
      <ul className="space-y-1">
        {[...(entries ?? [])].reverse().map((e) => (
          <li
            key={e.id}
            data-miss={e.id}
            className="flex items-start gap-2 text-sm text-text"
          >
            <span className={e.processed ? "text-main" : "text-sub"}>
              {e.processed ? "✓" : "•"}
            </span>
            <span className="flex-1">
              {e.text}
              <span className="block font-code text-[11px] text-sub">
                {new Date(e.id).toLocaleString()}
                {e.context && ` · ${e.context}`}
                {e.drills.length > 0 && ` → ${e.drills.join(", ")}`}
              </span>
            </span>
            <button
              type="button"
              className="text-xs text-sub hover:text-error"
              data-action="delete-miss"
              aria-label={`delete miss: ${e.text}`}
              onClick={() => void remove(e.id)}
            >
              delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
