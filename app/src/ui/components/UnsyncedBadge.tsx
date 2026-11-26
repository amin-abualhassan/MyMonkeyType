import { useData } from "../../data/store.ts";

/** Shown while finished attempts wait in the offline queue (API unreachable). */
export function UnsyncedBadge() {
  const unsynced = useData((s) => s.unsynced);
  if (unsynced === 0) return null;
  return (
    <span
      data-testid="unsynced-badge"
      title="The local server didn't answer; these attempts are kept in the browser and sent once it is back."
      className="ml-auto rounded bg-error/20 px-2 py-0.5 font-code text-xs text-error"
    >
      {unsynced} unsynced
    </span>
  );
}
