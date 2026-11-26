import { useMemo } from "react";
import { useContent } from "../../content/store.ts";
import type { AttemptRecord } from "../../data/schema.ts";
import { useData } from "../../data/store.ts";
import { usePracticeOptions } from "./selection.ts";
import { masteredLevel, type MasteryLevel } from "../../practice/mastery.ts";
import { fmt } from "../../practice/record.ts";
import { groupBySnippet } from "../../practice/stats.ts";
import { summarizeSession } from "../../practice/summary.ts";

/** End of a session (§5.2): totals, the weakest snippet, mastery changes. */
export function SessionSummaryView({
  attempts,
  masteryAtStart,
  onAgain,
  onSetup,
}: {
  attempts: readonly AttemptRecord[];
  masteryAtStart: Record<string, MasteryLevel>;
  onAgain: () => void;
  onSetup: () => void;
}) {
  const snippets = useContent((s) => s.snippets);
  const all = useData((s) => s.attempts);
  const mastery = usePracticeOptions().mastery;
  const summary = useMemo(() => {
    const grouped = groupBySnippet(all);
    const after = new Map(
      Object.keys(masteryAtStart).map((id) => [
        id,
        masteredLevel(grouped.get(id) ?? [], mastery),
      ]),
    );
    return summarizeSession(
      attempts,
      new Map(Object.entries(masteryAtStart)),
      after,
    );
  }, [attempts, all, masteryAtStart, mastery]);
  const title = (id: string) => snippets.find((s) => s.id === id)?.title ?? id;
  const level = (m: MasteryLevel) => (m < 0 ? "none" : `fade ${m}`);
  const btn =
    "rounded px-3 py-1.5 text-sm text-sub hover:bg-sub-alt hover:text-text";
  return (
    <section className="space-y-6" data-testid="session-summary">
      <h2 className="text-2xl text-main">session complete</h2>
      <div className="grid grid-cols-2 gap-4 font-code sm:grid-cols-5">
        <div>
          <div className="text-xs text-sub">attempts</div>
          <div className="text-xl text-text" data-testid="summary-attempts">
            {summary.attempts}
          </div>
        </div>
        <div>
          <div className="text-xs text-sub">time</div>
          <div className="text-xl text-text">{fmt.time(summary.activeMs)}</div>
        </div>
        <div>
          <div className="text-xs text-sub">avg cpm</div>
          <div className="text-xl text-text">{fmt.cpm(summary.avgCpm)}</div>
        </div>
        <div>
          <div className="text-xs text-sub">avg acc</div>
          <div className="text-xl text-text">
            {fmt.pct(summary.avgAccuracy)}
          </div>
        </div>
        <div>
          <div className="text-xs text-sub">errors · hints</div>
          <div className="text-xl text-text">
            {summary.errors} · {summary.hints}
          </div>
        </div>
      </div>
      {summary.weakest && (
        <p className="text-sm" data-testid="summary-weakest">
          <span className="text-sub">weakest </span>
          {title(summary.weakest.snippetId)} (
          {fmt.pct(summary.weakest.accuracy)}, {fmt.cpm(summary.weakest.cpm)}{" "}
          cpm)
        </p>
      )}
      {summary.masteryChanges.length > 0 && (
        <ul className="space-y-1 text-sm" data-testid="summary-mastery">
          {summary.masteryChanges.map((c) => (
            <li key={c.snippetId}>
              <span className="text-main">mastery</span> {title(c.snippetId)}:{" "}
              {level(c.from)} → {level(c.to)}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          className={btn}
          onClick={onAgain}
          data-testid="summary-again"
        >
          new session
        </button>
        <button type="button" className={btn} onClick={onSetup}>
          setup
        </button>
      </div>
    </section>
  );
}
