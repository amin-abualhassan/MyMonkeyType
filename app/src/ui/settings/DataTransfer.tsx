import { useState } from "react";
import { api } from "../../data/api.ts";
import { loadData, useData } from "../../data/store.ts";
import {
  makeBundle,
  parseBundle,
  type ImportMode,
  type ParsedBundle,
} from "../../data/transfer.ts";
import { localDay } from "../../practice/overview.ts";

const btn =
  "rounded bg-sub-alt px-3 py-1 text-xs text-text hover:text-main disabled:opacity-40";

/** Export all data as one JSON file; import one (merge or replace) (§7.4). */
export function DataTransfer() {
  const user = useData((s) => s.user);
  const attempts = useData((s) => s.attempts);
  const questionAttempts = useData((s) => s.questionAttempts);
  const [file, setFile] = useState<{ name: string; data: ParsedBundle } | null>(
    null,
  );
  const [mode, setMode] = useState<ImportMode>("merge");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const exportNow = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          makeBundle(user, attempts, new Date(), questionAttempts),
        ),
      ],
      {
        type: "application/json",
      },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mymonkeytype-data-${localDay(Date.now())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({
      ok: true,
      text: `exported ${attempts.length} attempts and your settings.`,
    });
  };

  const pick = async (f: File | undefined) => {
    setFile(null);
    setSure(false);
    if (!f) return;
    try {
      setFile({ name: f.name, data: parseBundle(await f.text()) });
      setMessage(null);
    } catch (e) {
      setMessage({ ok: false, text: `${f.name}: ${(e as Error).message}` });
    }
  };

  const importNow = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const out = await api.importData(
        mode,
        file.data.user,
        file.data.attempts,
        file.data.questionAttempts ?? [],
      );
      await loadData();
      setMessage({
        ok: true,
        text:
          mode === "replace"
            ? `replaced: ${out.attempts} attempts now (the old data is in data/backups/).`
            : `merged: ${out.added} new attempts, ${out.attempts} in all.`,
      });
      setFile(null);
      setSure(false);
    } catch (e) {
      setMessage({ ok: false, text: `import failed: ${(e as Error).message}` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-sm" data-testid="data-transfer">
      <div className="flex items-center gap-3">
        <button
          type="button"
          className={btn}
          data-testid="data-export"
          onClick={exportNow}
        >
          export all data
        </button>
        <span className="text-xs text-sub">
          {attempts.length} attempts, presets, marks and settings in one JSON
          file
        </span>
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-3 text-xs text-sub">
          import a file
          <input
            type="file"
            accept=".json,application/json"
            data-testid="data-import-file"
            className="text-xs text-text file:mr-3 file:rounded file:border-0 file:bg-sub-alt file:px-3 file:py-1 file:text-text"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
        </label>
        {file && (
          <div
            className="space-y-2 rounded bg-sub-alt/40 p-3"
            data-testid="data-import-ready"
          >
            <p className="text-xs text-text">
              {file.name}: {file.data.attempts.length} attempts
              {file.data.skipped
                ? ` (${file.data.skipped} unreadable, skipped)`
                : ""}
            </p>
            <div className="flex flex-wrap gap-4 text-xs text-text">
              {(["merge", "replace"] as const).map((m) => (
                <label key={m} className="flex items-center gap-1.5">
                  <input
                    type="radio"
                    name="import-mode"
                    data-testid={`data-import-${m}`}
                    checked={mode === m}
                    onChange={() => {
                      setMode(m);
                      setSure(false);
                    }}
                  />
                  {m === "merge"
                    ? "merge (add new attempts, presets and marks; keep my settings)"
                    : "replace everything with this file"}
                </label>
              ))}
            </div>
            {mode === "replace" && (
              <label className="flex items-center gap-1.5 text-xs text-error">
                <input
                  type="checkbox"
                  data-testid="data-import-sure"
                  checked={sure}
                  onChange={(e) => setSure(e.target.checked)}
                />
                replace my history and settings (a backup is kept in
                data/backups/)
              </label>
            )}
            <button
              type="button"
              className={btn}
              data-testid="data-import"
              disabled={busy || (mode === "replace" && !sure)}
              onClick={() => void importNow()}
            >
              {busy ? "importing…" : "import"}
            </button>
          </div>
        )}
      </div>
      {message && (
        <p
          className={`text-xs ${message.ok ? "text-main" : "text-error"}`}
          data-testid="data-message"
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
