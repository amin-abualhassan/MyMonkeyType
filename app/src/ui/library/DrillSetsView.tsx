/**
 * Library → drill sets (Phase 2.5, D4.3): one row per set with its items,
 * solid count, done ✓, last practised and due count, and "practise this set".
 */
import { useState } from "react";
import { setProgress } from "../../practice/drills.ts";
import { useCards } from "../practice/cards.ts";
import { drillSetQuery } from "../practice/drill-actions.ts";
import { useDrillProgress } from "../practice/drill-progress.ts";

function ago(t: number | null, now: number): string {
  if (t === null) return "never";
  const d = Math.floor((now - t) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

export function DrillSetsView({
  onPractise,
}: {
  onPractise: (query: string) => void;
}) {
  const progress = useDrillProgress();
  const cards = useCards();
  // the clock is read once, when the view opens
  const [now] = useState(() => Date.now());
  const rows = progress.sets.map((set) =>
    setProgress(set, progress.items, cards.card, now),
  );
  const done = rows.filter((r) => r.done).length;
  if (rows.length === 0)
    return (
      <p className="py-8 text-center text-sub" data-testid="drill-sets-empty">
        no drill sets yet.
      </p>
    );
  return (
    <div className="space-y-2" data-testid="drill-sets">
      <p className="text-sm text-sub" data-testid="drill-sets-summary">
        {done} of {rows.length} sets done · a set is done when every item is
        solid (clean recalls on 2 different days)
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-sub-alt text-left text-xs text-sub">
              <th className="px-2 py-2">set</th>
              <th className="px-2 py-2 text-right">items</th>
              <th className="px-2 py-2 text-right">solid</th>
              <th className="px-2 py-2 text-center">done</th>
              <th className="px-2 py-2">last practised</th>
              <th className="px-2 py-2 text-right">due</th>
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.set.id}
                data-set={r.set.id}
                className="border-b border-sub-alt/40"
              >
                <td className="px-2 py-1.5 text-text">{r.set.title}</td>
                <td
                  className="px-2 py-1.5 text-right font-code"
                  data-col="items"
                >
                  {r.items}
                </td>
                <td
                  className="px-2 py-1.5 text-right font-code"
                  data-col="solid"
                >
                  {r.solid}
                </td>
                <td
                  className="px-2 py-1.5 text-center text-main"
                  data-col="done"
                >
                  {r.done ? "✓" : ""}
                </td>
                <td className="px-2 py-1.5 text-sub" data-col="last">
                  {ago(r.lastPractisedAt, now)}
                </td>
                <td className="px-2 py-1.5 text-right font-code" data-col="due">
                  {r.due}
                </td>
                <td className="px-2 py-1.5 text-right">
                  <button
                    type="button"
                    data-action="practise-set"
                    className="rounded bg-sub-alt px-2 py-0.5 text-xs text-text hover:bg-main hover:text-bg"
                    onClick={() => onPractise(drillSetQuery(r.set))}
                  >
                    practise this set
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
