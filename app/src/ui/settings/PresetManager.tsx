import { useState } from "react";
import {
  defaultPresetId,
  duplicate,
  exportPreset,
  importPreset,
  overwrite,
  PresetError,
  remove,
  rename,
  saveAs,
  setDefault,
  type AppearanceData,
  type Preset,
  type AllData,
  type AnyKind,
} from "../../presets/presets.ts";
import {
  saveStore,
  useDecks,
  usePresets,
  usePresetStore,
} from "../app-state.ts";
import { switchAppearance } from "../appearance.ts";
import { useContent } from "../../content/store.ts";

const btn =
  "rounded px-2 py-0.5 text-xs text-sub hover:bg-sub-alt hover:text-text disabled:opacity-30";
const input =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

/** All preset operations for one kind (§5.4). `current` is what "save as"/"overwrite" store. */
export function PresetManager<K extends AnyKind>({
  kind,
  current,
}: {
  kind: K;
  current: AllData[K] | null;
}) {
  const store = usePresetStore();
  const decks = useDecks();
  const presets = usePresets(kind);
  const recipes = useContent((s) => s.recipes);
  const extra =
    kind === "practice"
      ? (decks as never)
      : kind === "recipe"
        ? ((recipes ?? []) as never)
        : [];
  const [message, setMessage] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(
    null,
  );
  const [newName, setNewName] = useState("");
  const [exported, setExported] = useState<string | null>(null);
  const [importText, setImportText] = useState("");
  const def = defaultPresetId(store, kind);

  const act = (fn: () => void) => {
    try {
      fn();
      setMessage(null);
    } catch (e) {
      setMessage(
        e instanceof PresetError || e instanceof Error ? e.message : String(e),
      );
    }
  };

  return (
    <div className="space-y-3" data-testid={`presets-${kind}`}>
      <ul className="divide-y divide-sub-alt rounded bg-bg ring-1 ring-sub-alt">
        {presets.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center gap-2 px-3 py-1.5"
            data-preset-row={p.id}
          >
            {renaming?.id === p.id ? (
              <input
                autoFocus
                className={input}
                data-testid="rename-input"
                value={renaming.name}
                onChange={(e) =>
                  setRenaming({ id: p.id, name: e.target.value })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter")
                    act(() => {
                      saveStore(rename(store, kind, p.id, renaming.name));
                      setRenaming(null);
                    });
                  if (e.key === "Escape") setRenaming(null);
                }}
              />
            ) : (
              <span className="text-sm text-text" data-testid="preset-name">
                {p.name}
              </span>
            )}
            <span className="text-xs text-sub">
              {p.builtIn
                ? p.id.startsWith("deck-")
                  ? "file deck"
                  : p.id.startsWith("recipe-")
                    ? "file recipe"
                    : "built-in"
                : "yours"}
            </span>
            {p.id === def && (
              <span className="rounded bg-main px-1.5 text-[11px] text-bg">
                default
              </span>
            )}
            <span className="ml-auto flex gap-1">
              {!p.builtIn && current !== null && (
                <button
                  type="button"
                  className={btn}
                  data-action="overwrite"
                  onClick={() =>
                    act(() => saveStore(overwrite(store, kind, p.id, current)))
                  }
                >
                  overwrite
                </button>
              )}
              {!p.builtIn && (
                <button
                  type="button"
                  className={btn}
                  data-action="rename"
                  onClick={() => setRenaming({ id: p.id, name: p.name })}
                >
                  rename
                </button>
              )}
              <button
                type="button"
                className={btn}
                data-action="duplicate"
                onClick={() =>
                  act(() =>
                    saveStore(duplicate(store, kind, p.id, extra).store),
                  )
                }
              >
                duplicate
              </button>
              {!p.builtIn && (
                <button
                  type="button"
                  className={btn}
                  data-action="delete"
                  onClick={() =>
                    act(() => saveStore(remove(store, kind, p.id)))
                  }
                >
                  delete
                </button>
              )}
              <button
                type="button"
                className={btn}
                data-action="default"
                disabled={p.id === def}
                onClick={() =>
                  act(() => {
                    saveStore(setDefault(store, kind, p.id, extra));
                    // the default look is also the one you switch to now
                    if (kind === "appearance")
                      switchAppearance(p as Preset<AppearanceData>);
                  })
                }
              >
                set default
              </button>
              <button
                type="button"
                className={btn}
                data-action="export"
                onClick={() => setExported(exportPreset(kind, p))}
              >
                export
              </button>
            </span>
          </li>
        ))}
      </ul>
      {current !== null && (
        <div className="flex gap-2">
          <input
            className={`${input} w-72`}
            placeholder={`save current ${kind} settings as…`}
            data-testid={`saveas-${kind}-name`}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button
            type="button"
            className={btn}
            data-testid={`saveas-${kind}`}
            onClick={() =>
              act(() => {
                saveStore(saveAs(store, kind, newName, current).store);
                setNewName("");
              })
            }
          >
            save as
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <textarea
          className={`${input} h-16 flex-1 font-code`}
          placeholder="paste an exported preset (JSON) to import it"
          data-testid={`import-${kind}-text`}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
        <button
          type="button"
          className={btn}
          data-testid={`import-${kind}`}
          onClick={() =>
            act(() => {
              saveStore(importPreset(store, kind, importText).store);
              setImportText("");
            })
          }
        >
          import
        </button>
      </div>
      {exported && (
        <div className="space-y-1">
          <textarea
            readOnly
            className={`${input} h-28 w-full font-code`}
            data-testid={`export-${kind}-text`}
            value={exported}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className={btn}
              onClick={() => void navigator.clipboard?.writeText(exported)}
            >
              copy
            </button>
            <a
              className={btn}
              download={`mymonkeytype-${kind}-preset.json`}
              href={URL.createObjectURL(
                new Blob([exported], { type: "application/json" }),
              )}
            >
              download
            </a>
            <button
              type="button"
              className={btn}
              onClick={() => setExported(null)}
            >
              close
            </button>
          </div>
        </div>
      )}
      {message && (
        <p className="text-xs text-error" data-testid={`presets-${kind}-error`}>
          {message}
        </p>
      )}
    </div>
  );
}
