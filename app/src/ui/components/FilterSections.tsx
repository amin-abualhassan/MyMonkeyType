import { useState } from "react";
import { SR_STATES, type PracticeFilters } from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import { useFacetOptions } from "../practice/selection.ts";
import {
  ChipGroup,
  RangeInput,
  Section,
  YesNoSelect,
} from "./FilterControls.tsx";

const input =
  "rounded bg-sub-alt px-2 py-1 text-xs text-text outline-none focus:ring-1 focus:ring-main";

/** Every content and history filter (§5.1), shared by the setup drawer and the library. */
export function FilterSections({
  filters: f,
  onChange,
}: {
  filters: PracticeFilters;
  onChange: (filters: PracticeFilters) => void;
}) {
  const opts = useFacetOptions();
  const snippets = useContent((s) => s.snippets);
  const [pick, setPick] = useState("");
  const setF = <K extends keyof PracticeFilters>(
    key: K,
    value: PracticeFilters[K],
  ) => {
    const rest = Object.fromEntries(
      Object.entries(f).filter(([k]) => k !== key),
    ) as PracticeFilters;
    onChange(value === undefined ? rest : { ...rest, [key]: value });
  };

  return (
    <>
      <Section title="content">
        <ChipGroup
          label="kind"
          testId="kinds"
          options={opts.kinds}
          value={f.kinds}
          onChange={(v) => setF("kinds", v)}
        />
        <ChipGroup
          label="folder"
          testId="paths"
          options={opts.paths}
          value={f.paths}
          onChange={(v) => setF("paths", v)}
        />
        <ChipGroup
          label="topics"
          testId="topics"
          multi
          options={opts.topics}
          value={f.topics}
          onChange={(v) => setF("topics", v)}
        />
        <ChipGroup
          label="patterns"
          testId="patterns"
          multi
          options={opts.patterns}
          value={f.patterns}
          onChange={(v) => setF("patterns", v)}
        />
        <ChipGroup
          label="data structures"
          testId="structures"
          multi
          options={opts.structures}
          value={f.structures}
          onChange={(v) => setF("structures", v)}
        />
        <ChipGroup
          label="tags"
          testId="tags"
          multi
          options={opts.tags}
          value={f.tags}
          onChange={(v) => setF("tags", v)}
        />
        <ChipGroup
          label="difficulty"
          testId="difficulty"
          options={opts.difficulty}
          value={f.difficulty}
          onChange={(v) => setF("difficulty", v)}
        />
        <ChipGroup
          label="sources"
          testId="sources"
          multi
          options={opts.sources}
          value={f.sources}
          onChange={(v) => setF("sources", v)}
        />
        <RangeInput
          label="problem number"
          testId="problemNumber"
          value={f.problemNumber}
          onChange={(v) => setF("problemNumber", v)}
        />
        <RangeInput
          label="typed lines"
          testId="typedLines"
          value={f.typedLines}
          onChange={(v) => setF("typedLines", v)}
        />
        <RangeInput
          label="characters"
          testId="chars"
          value={f.chars}
          onChange={(v) => setF("chars", v)}
        />
        <YesNoSelect
          label="has prompt"
          testId="hasPrompt"
          value={f.hasPrompt}
          onChange={(v) => setF("hasPrompt", v)}
        />
        <YesNoSelect
          label="has prefill"
          testId="hasPrefill"
          value={f.hasPrefill}
          onChange={(v) => setF("hasPrefill", v)}
        />
        <YesNoSelect
          label="has variants"
          testId="hasVariants"
          value={f.hasVariants}
          onChange={(v) => setF("hasVariants", v)}
        />
        <label className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">search (incl. code)</span>
          <input
            className={`${input} flex-1`}
            data-testid="filter-text"
            placeholder="e.g. heapq, bisect, two pointers"
            value={f.text ?? ""}
            onChange={(e) => setF("text", e.target.value || undefined)}
          />
        </label>
        <div className="flex items-center gap-2 text-xs text-sub">
          <span className="w-32">specific snippets</span>
          <select
            className={`${input} flex-1`}
            data-testid="filter-ids-pick"
            value={pick}
            onChange={(e) => {
              setPick("");
              if (e.target.value)
                setF("ids", [...new Set([...(f.ids ?? []), e.target.value])]);
            }}
          >
            <option value="">add a snippet…</option>
            {snippets.map((sn) => (
              <option key={sn.id} value={sn.id}>
                {sn.title}
              </option>
            ))}
          </select>
        </div>
        {f.ids && f.ids.length > 0 && (
          <div
            className="flex flex-wrap gap-1.5 pl-34"
            data-testid="filter-ids"
          >
            {f.ids.map((id) => (
              <button
                key={id}
                type="button"
                className="rounded bg-main px-2 py-0.5 text-xs text-bg"
                onClick={() =>
                  setF(
                    "ids",
                    f.ids!.filter((x) => x !== id).length
                      ? f.ids!.filter((x) => x !== id)
                      : undefined,
                  )
                }
              >
                {snippets.find((x) => x.id === id)?.title ?? id} ✕
              </button>
            ))}
          </div>
        )}
      </Section>

      <Section title="history">
        <YesNoSelect<"never" | "practised">
          label="practised"
          testId="practised"
          options={["never", "practised"]}
          value={f.practised}
          onChange={(v) => setF("practised", v)}
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
          <span className="w-32">last practised</span>
          <span>after</span>
          <input
            type="date"
            className={input}
            data-testid="filter-after"
            value={f.lastPractised?.after ?? ""}
            onChange={(e) =>
              setF(
                "lastPractised",
                cleanDates({
                  ...f.lastPractised,
                  after: e.target.value || undefined,
                }),
              )
            }
          />
          <span>before</span>
          <input
            type="date"
            className={input}
            data-testid="filter-before"
            value={f.lastPractised?.before ?? ""}
            onChange={(e) =>
              setF(
                "lastPractised",
                cleanDates({
                  ...f.lastPractised,
                  before: e.target.value || undefined,
                }),
              )
            }
          />
          <span>or more than</span>
          <input
            type="number"
            min={0}
            className={`${input} w-16`}
            data-testid="filter-older"
            value={f.lastPractised?.olderThanDays ?? ""}
            onChange={(e) =>
              setF(
                "lastPractised",
                cleanDates({
                  ...f.lastPractised,
                  olderThanDays:
                    e.target.value === "" ? undefined : Number(e.target.value),
                }),
              )
            }
          />
          <span>days ago</span>
        </div>
        <RangeInput
          label="attempts"
          testId="attempts"
          value={f.attempts}
          onChange={(v) => setF("attempts", v)}
        />
        <RangeInput
          label="best accuracy"
          testId="bestAccuracy"
          unit="%"
          value={f.bestAccuracy}
          onChange={(v) => setF("bestAccuracy", v)}
        />
        <RangeInput
          label="last accuracy"
          testId="lastAccuracy"
          unit="%"
          value={f.lastAccuracy}
          onChange={(v) => setF("lastAccuracy", v)}
        />
        <RangeInput
          label="average accuracy"
          testId="avgAccuracy"
          unit="%"
          value={f.avgAccuracy}
          onChange={(v) => setF("avgAccuracy", v)}
        />
        <RangeInput
          label="best cpm"
          testId="bestCpm"
          value={f.bestCpm}
          onChange={(v) => setF("bestCpm", v)}
        />
        <RangeInput
          label="last cpm"
          testId="lastCpm"
          value={f.lastCpm}
          onChange={(v) => setF("lastCpm", v)}
        />
        <RangeInput
          label="best time"
          testId="bestTimeSec"
          unit="s"
          value={f.bestTimeSec}
          onChange={(v) => setF("bestTimeSec", v)}
        />
        <ChipGroup
          label="trend"
          testId="trend"
          options={opts.trend}
          value={f.trend}
          onChange={(v) => setF("trend", v)}
        />
        <RangeInput
          label="mistakes / 100 chars"
          testId="mistakeRate"
          step={0.1}
          value={f.mistakeRate}
          onChange={(v) => setF("mistakeRate", v)}
        />
        <RangeInput
          label="hints / attempt"
          testId="hintRate"
          step={0.1}
          value={f.hintRate}
          onChange={(v) => setF("hintRate", v)}
        />
        <ChipGroup
          label="mastered fade level"
          testId="mastered"
          options={opts.mastered}
          value={f.mastered}
          onChange={(v) => setF("mastered", v)}
        />
        <YesNoSelect
          label="starred"
          testId="starred"
          value={f.starred}
          onChange={(v) => setF("starred", v)}
        />
        <YesNoSelect
          label="flagged hard"
          testId="flagged"
          value={f.flagged}
          onChange={(v) => setF("flagged", v)}
        />
        <YesNoSelect<"yes" | "no" | "any">
          label="hidden"
          testId="hidden"
          options={["yes", "any"]}
          labels={{ yes: "only hidden", any: "include hidden" }}
          unsetLabel="leave out"
          value={f.hidden === "no" ? undefined : f.hidden}
          onChange={(v) => setF("hidden", v)}
        />
        <YesNoSelect
          label="changed since last"
          testId="changedSinceLast"
          value={f.changedSinceLast}
          onChange={(v) => setF("changedSinceLast", v)}
        />
        <YesNoSelect
          label="has struggling lines"
          testId="struggling"
          value={f.struggling}
          onChange={(v) => setF("struggling", v)}
        />
      </Section>
      {(opts.drillSets.length > 0 || opts.drillTypes.length > 0) && (
        <Section title="drills" testId="filters-drills">
          <ChipGroup
            label="drill type"
            testId="drillTypes"
            options={opts.drillTypes}
            value={f.drillTypes}
            onChange={(v) => setF("drillTypes", v)}
          />
          <ChipGroup
            label="drill set"
            testId="drillSets"
            options={opts.drillSets}
            labels={opts.drillSetTitles}
            value={f.drillSets}
            onChange={(v) => setF("drillSets", v)}
          />
          <YesNoSelect
            label="solid (clean on 2 days)"
            testId="solid"
            value={f.solid}
            onChange={(v) => setF("solid", v)}
          />
        </Section>
      )}
      <Section title="spaced repetition" testId="filters-sr">
        <ChipGroup
          label="card state"
          testId="srState"
          options={[...SR_STATES]}
          value={f.srState}
          onChange={(v) => setF("srState", v)}
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-sub">
          <span className="w-32">due</span>
          <select
            className={input}
            data-testid="filter-due"
            value={f.due ? f.due.kind : ""}
            onChange={(e) => {
              const k = e.target.value;
              setF(
                "due",
                k === ""
                  ? undefined
                  : k === "now" || k === "today"
                    ? { kind: k }
                    : {
                        kind: k as "next" | "overdue",
                        days: f.due && "days" in f.due ? f.due.days : 7,
                      },
              );
            }}
          >
            <option value="">any</option>
            <option value="now">due now</option>
            <option value="today">due today</option>
            <option value="next">due in the next…</option>
            <option value="overdue">overdue by more than…</option>
          </select>
          {f.due && "days" in f.due && (
            <>
              <input
                type="number"
                min={0}
                className={`${input} w-16`}
                data-testid="filter-due-days"
                value={f.due.days}
                onChange={(e) =>
                  setF("due", {
                    kind: (f.due as { kind: "next" | "overdue" }).kind,
                    days: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                  })
                }
              />
              <span>days</span>
            </>
          )}
        </div>
        <RangeInput
          label="retrievability"
          testId="retrievability"
          unit="%"
          value={f.retrievability}
          onChange={(v) => setF("retrievability", v)}
        />
        <RangeInput
          label="stability (days)"
          testId="stability"
          value={f.stability}
          onChange={(v) => setF("stability", v)}
        />
        <RangeInput
          label="lapses"
          testId="lapses"
          value={f.lapses}
          onChange={(v) => setF("lapses", v)}
        />
      </Section>
    </>
  );
}

function cleanDates(d: {
  after?: string | undefined;
  before?: string | undefined;
  olderThanDays?: number | undefined;
}) {
  const out: { after?: string; before?: string; olderThanDays?: number } = {};
  if (d.after) out.after = d.after;
  if (d.before) out.before = d.before;
  if (d.olderThanDays !== undefined && Number.isFinite(d.olderThanDays))
    out.olderThanDays = d.olderThanDays;
  return Object.keys(out).length ? out : undefined;
}
