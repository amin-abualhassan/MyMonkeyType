/** Small controls for the setup drawer: tri-state chips, ranges, yes/no selects. */
import type {
  ChipFilter,
  ChipState,
  Range,
  YesNo,
} from "../../content/filters.ts";

const chipClass: Record<ChipState | "off", string> = {
  off: "bg-sub-alt text-sub hover:text-text",
  include: "bg-main text-bg",
  exclude: "bg-error/80 text-bg line-through",
};

/** Click: ignore → include → exclude → ignore. */
export function ChipGroup({
  label,
  testId,
  options,
  value,
  onChange,
  multi,
  labels,
}: {
  label: string;
  testId: string;
  options: readonly string[];
  value: ChipFilter | undefined;
  onChange: (v: ChipFilter | undefined) => void;
  /** show the any/all switch (multi-value fields) */
  multi?: boolean;
  /** what a chip shows, when not its value (drill sets show their titles) */
  labels?: ReadonlyMap<string, string>;
}) {
  const values = value?.values ?? {};
  const mode = value?.mode ?? "any";
  const set = (opt: string) => {
    const cur = values[opt];
    const rest = Object.fromEntries(
      Object.entries(values).filter(([k]) => k !== opt),
    );
    const next: Record<string, ChipState> =
      cur === undefined
        ? { ...values, [opt]: "include" }
        : cur === "include"
          ? { ...values, [opt]: "exclude" }
          : rest;
    onChange(Object.keys(next).length ? { values: next, mode } : undefined);
  };
  if (options.length === 0) return null;
  return (
    <div data-testid={`filter-${testId}`} className="space-y-1.5">
      <div className="flex items-center gap-2 text-xs text-sub">
        <span>{label}</span>
        {multi && (
          <button
            type="button"
            data-testid={`filter-${testId}-mode`}
            className="rounded bg-sub-alt px-1.5 text-[11px] hover:text-text"
            onClick={() =>
              value &&
              onChange({ ...value, mode: mode === "any" ? "all" : "any" })
            }
            title="match any or all of the included values"
          >
            {mode}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const state = values[opt] ?? "off";
          return (
            <button
              key={opt}
              type="button"
              data-chip={opt}
              data-state={state}
              onClick={() => set(opt)}
              className={`rounded px-2 py-0.5 text-xs transition-colors ${chipClass[state]}`}
            >
              {labels?.get(opt) ?? opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function RangeInput({
  label,
  testId,
  value,
  onChange,
  step = 1,
  unit,
}: {
  label: string;
  testId: string;
  value: Range | undefined;
  onChange: (v: Range | undefined) => void;
  step?: number;
  unit?: string;
}) {
  const update = (key: "min" | "max", raw: string) => {
    const other = key === "min" ? "max" : "min";
    const next: Range = {
      ...(value?.[other] === undefined ? {} : { [other]: value[other] }),
      ...(raw === "" ? {} : { [key]: Number(raw) }),
    };
    onChange(
      next.min === undefined && next.max === undefined ? undefined : next,
    );
  };
  const input =
    "w-20 rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none focus:ring-1 focus:ring-main";
  return (
    <label
      className="flex items-center gap-2 text-xs text-sub"
      data-testid={`filter-${testId}`}
    >
      <span className="w-32">{label}</span>
      <input
        type="number"
        step={step}
        aria-label={`${label} min`}
        data-testid={`filter-${testId}-min`}
        className={input}
        value={value?.min ?? ""}
        onChange={(e) => update("min", e.target.value)}
      />
      <span>to</span>
      <input
        type="number"
        step={step}
        aria-label={`${label} max`}
        data-testid={`filter-${testId}-max`}
        className={input}
        value={value?.max ?? ""}
        onChange={(e) => update("max", e.target.value)}
      />
      {unit && <span>{unit}</span>}
    </label>
  );
}

export function YesNoSelect<T extends string = YesNo>({
  label,
  testId,
  value,
  onChange,
  options = ["yes", "no"] as unknown as readonly T[],
  labels = {},
  unsetLabel = "any",
}: {
  label: string;
  testId: string;
  value: T | undefined;
  onChange: (v: T | undefined) => void;
  options?: readonly T[];
  /** display text per option (default: the value) */
  labels?: Partial<Record<T, string>>;
  /** display text for "no filter" */
  unsetLabel?: string;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-sub">
      <span className="w-32">{label}</span>
      <select
        data-testid={`filter-${testId}`}
        className="rounded bg-sub-alt px-2 py-0.5 text-xs text-text outline-none"
        value={value ?? ""}
        onChange={(e) =>
          onChange(e.target.value === "" ? undefined : (e.target.value as T))
        }
      >
        <option value="">{unsetLabel}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {labels[o] ?? o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Section({
  title,
  children,
  testId,
}: {
  title: string;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <section className="space-y-3" data-testid={testId}>
      <h3 className="text-sm text-main">{title}</h3>
      {children}
    </section>
  );
}
