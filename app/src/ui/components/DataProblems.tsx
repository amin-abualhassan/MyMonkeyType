import { useData } from "../../data/store.ts";

/** Shown when data/ can't be read, so nothing is silently lost or overwritten. */
export function DataProblems() {
  const userError = useData((s) => s.userError);
  const historyError = useData((s) => s.historyError);
  if (!userError && !historyError) return null;
  return (
    <div
      role="alert"
      data-testid="data-problems"
      className="mb-4 space-y-1 rounded-lg bg-error/15 p-3 text-sm text-text ring-1 ring-error/50"
    >
      {userError && (
        <p data-testid="user-error">
          <span className="text-error">data/user.json can&apos;t be read</span>{" "}
          ({userError}). Your presets, settings and marks are left untouched on
          disk; changes made now are not saved until the file is fixed (copies
          are in data/backups/). Switch away and back to this tab to retry.
        </p>
      )}
      {historyError && (
        <p data-testid="history-error">
          <span className="text-error">
            data/history.jsonl can&apos;t be read
          </span>{" "}
          ({historyError}). New attempts are still saved.
        </p>
      )}
    </div>
  );
}
