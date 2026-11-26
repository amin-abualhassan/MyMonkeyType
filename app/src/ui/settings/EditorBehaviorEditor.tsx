import type { EditorBehavior } from "../../editor/behavior.ts";

type Toggle = { key: keyof EditorBehavior; label: string; group: string };

/** Every editor behaviour toggle (§6.1). */
export const BEHAVIOR_TOGGLES: readonly Toggle[] = [
  {
    key: "autoIndentOnEnter",
    label: "auto-indent on Enter",
    group: "indentation",
  },
  { key: "indentAfterColon", label: "indent after ':'", group: "indentation" },
  {
    key: "autoDedentKeywords",
    label: "auto-dedent else / elif / except / finally",
    group: "indentation",
  },
  {
    key: "autoDedentAfterExit",
    label: "auto-dedent after return / pass / break / continue / raise",
    group: "indentation",
  },
  {
    key: "backspaceIndent",
    label: "Backspace removes a whole indent level",
    group: "indentation",
  },
  {
    key: "tabInsertsSpaces",
    label: "Tab inserts spaces",
    group: "indentation",
  },
  {
    key: "autoCloseBrackets",
    label: "auto-close brackets",
    group: "brackets and quotes",
  },
  {
    key: "autoCloseQuotes",
    label: "auto-close quotes",
    group: "brackets and quotes",
  },
  {
    key: "typeOverClosing",
    label: "type over closing characters",
    group: "brackets and quotes",
  },
  {
    key: "autoSurround",
    label: "auto-surround selections",
    group: "brackets and quotes",
  },
  { key: "suggestions", label: "suggestions", group: "assistance" },
  {
    key: "wordBasedSuggestions",
    label: "word-based suggestions",
    group: "assistance",
  },
  {
    key: "bracketPairColors",
    label: "bracket-pair colours",
    group: "assistance",
  },
  {
    key: "matchBrackets",
    label: "matching-bracket highlight",
    group: "assistance",
  },
  { key: "indentGuides", label: "indent guides", group: "assistance" },
  { key: "errorSound", label: "error sound", group: "mistakes" },
  { key: "errorFlash", label: "error flash", group: "mistakes" },
];

export function EditorBehaviorEditor({
  value,
  onChange,
}: {
  value: EditorBehavior;
  onChange: (b: EditorBehavior) => void;
}) {
  const groups = [...new Set(BEHAVIOR_TOGGLES.map((t) => t.group))];
  const select =
    "rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none";
  return (
    <div className="grid gap-4 sm:grid-cols-2" data-testid="behavior-editor">
      {groups.map((g) => (
        <fieldset key={g} className="space-y-1">
          <legend className="mb-1 text-xs text-sub">{g}</legend>
          {BEHAVIOR_TOGGLES.filter((t) => t.group === g).map((t) => (
            <label
              key={t.key}
              className="flex items-center gap-2 text-sm text-text"
            >
              <input
                type="checkbox"
                data-toggle={t.key}
                checked={Boolean(value[t.key])}
                onChange={(e) =>
                  onChange({ ...value, [t.key]: e.target.checked })
                }
              />
              {t.label}
            </label>
          ))}
        </fieldset>
      ))}
      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs text-sub">mode and hints</legend>
        <label className="flex items-center gap-2 text-sm text-text">
          mistake mode
          <select
            className={select}
            data-toggle="mistakeMode"
            value={value.mistakeMode}
            onChange={(e) =>
              onChange({
                ...value,
                mistakeMode: e.target.value as EditorBehavior["mistakeMode"],
              })
            }
          >
            <option value="strict">strict</option>
            <option value="free">free</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-text">
          a hint reveals
          <select
            className={select}
            data-toggle="hintReveals"
            value={value.hintReveals}
            onChange={(e) =>
              onChange({
                ...value,
                hintReveals: e.target.value as EditorBehavior["hintReveals"],
              })
            }
          >
            <option value="token">the next token</option>
            <option value="line">the rest of the line</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-text">
          tab size
          <input
            type="number"
            min={2}
            max={8}
            className={`${select} w-14`}
            data-toggle="tabSize"
            value={value.tabSize}
            onChange={(e) =>
              onChange({
                ...value,
                tabSize: Math.min(8, Math.max(2, Number(e.target.value) || 4)),
              })
            }
          />
        </label>
      </fieldset>
    </div>
  );
}
