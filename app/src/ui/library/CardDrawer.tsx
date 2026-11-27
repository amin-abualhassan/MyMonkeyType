/**
 * A unit's spaced-repetition card (docs/PLAN_PHASE2.md P2-5.2/P2-5.3): its
 * state and FSRS numbers, the review log, and the card actions (reset, bury,
 * suspend / unsuspend, forget mastery), each of which can be undone here.
 */
import { Rating } from "ts-fsrs";
import type { IndexedSnippet } from "../../content/types.ts";
import type { DerivedCard, SrEvent, SrEventType } from "../../practice/srs.ts";
import { addCardEvent, undoCardEvent } from "../practice/cards.ts";

const RATING: Record<number, string> = {
  [Rating.Again]: "again",
  [Rating.Hard]: "hard",
  [Rating.Good]: "good",
  [Rating.Easy]: "easy",
};

export const EVENT_LABELS: Record<SrEventType, string> = {
  reset: "reset to new",
  bury: "bury until tomorrow",
  suspend: "suspend",
  unsuspend: "unsuspend",
  "forget-mastery": "forget mastery",
};

const when = (iso: string | number) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export function dueLabel(card: DerivedCard | null, now: number): string {
  if (!card || card.state !== "review" || card.due === null) return "–";
  const days = (card.due - now) / 86_400_000;
  if (days <= 0) return days > -1 ? "now" : `${Math.floor(-days)}d overdue`;
  if (days < 1) return "today";
  return `in ${Math.round(days)}d`;
}

export function CardDrawer({
  snippet,
  card,
  events,
  now,
  onClose,
}: {
  snippet: IndexedSnippet;
  card: DerivedCard | null;
  events: readonly SrEvent[];
  now: number;
  onClose: () => void;
}) {
  const mine = events.filter((e) => e.cardId === snippet.id);
  const btn =
    "rounded bg-sub-alt px-2 py-1 text-xs text-sub hover:text-text disabled:opacity-40";
  const act = (t: SrEventType) => () => addCardEvent(snippet.id, t);
  const rows: [string, string][] = card
    ? [
        ["state", card.state],
        ["due", dueLabel(card, now)],
        [
          "retrievability",
          card.retrievability === null
            ? "–"
            : `${Math.round(card.retrievability * 100)}%`,
        ],
        [
          "stability",
          card.stability === null ? "–" : `${card.stability.toFixed(1)} days`,
        ],
        [
          "difficulty",
          card.difficulty === null ? "–" : card.difficulty.toFixed(2),
        ],
        ["reviews", String(card.reps)],
        ["lapses", String(card.lapses)],
        [
          "mastered (fade 2)",
          card.masteredAt ? when(card.masteredAt) : "not yet",
        ],
      ]
    : [];
  return (
    <div
      role="dialog"
      aria-label="card details"
      data-testid="card-drawer"
      className="fixed inset-y-0 right-0 z-40 flex w-[min(460px,100vw)] flex-col gap-4 overflow-y-auto bg-bg p-5 shadow-2xl ring-1 ring-sub-alt"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg text-text">card · {snippet.title}</h2>
          <p className="font-code text-[11px] text-sub">{snippet.id}</p>
        </div>
        <button
          type="button"
          aria-label="close card"
          className="text-sub hover:text-text"
          onClick={onClose}
          autoFocus
        >
          ✕
        </button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-sub">{k}</dt>
            <dd
              className="font-code text-text"
              data-testid={`card-${k.split(" ")[0]}`}
            >
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <div
        className="flex flex-wrap gap-1.5"
        role="toolbar"
        aria-label="card actions"
      >
        <button
          type="button"
          className={btn}
          data-testid="card-reset"
          onClick={act("reset")}
        >
          {EVENT_LABELS.reset}
        </button>
        <button
          type="button"
          className={btn}
          data-testid="card-bury"
          disabled={card?.state === "buried"}
          onClick={act("bury")}
        >
          {EVENT_LABELS.bury}
        </button>
        {card?.state === "suspended" ? (
          <button
            type="button"
            className={btn}
            data-testid="card-unsuspend"
            onClick={act("unsuspend")}
          >
            {EVENT_LABELS.unsuspend}
          </button>
        ) : (
          <button
            type="button"
            className={btn}
            data-testid="card-suspend"
            onClick={act("suspend")}
          >
            {EVENT_LABELS.suspend}
          </button>
        )}
        <button
          type="button"
          className={btn}
          data-testid="card-forget"
          onClick={act("forget-mastery")}
        >
          {EVENT_LABELS["forget-mastery"]}
        </button>
      </div>
      {mine.length > 0 && (
        <section>
          <h3 className="mb-1 text-xs text-sub">card actions</h3>
          <ul className="space-y-1 text-xs" data-testid="card-events">
            {[...mine].reverse().map((e) => (
              <li key={e.id} className="flex items-center gap-2">
                <span className="text-text">{EVENT_LABELS[e.type]}</span>
                <span className="text-sub">{when(e.at)}</span>
                <button
                  type="button"
                  className="ml-auto text-main hover:underline"
                  data-testid="card-undo"
                  onClick={() => undoCardEvent(e.id)}
                >
                  undo
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h3 className="mb-1 text-xs text-sub">review log</h3>
        <table className="w-full text-xs" data-testid="card-log">
          <tbody className="font-code">
            {(card?.log ?? []).map((l) => (
              <tr key={l.attemptId} className="text-text">
                <td className="py-0.5 pr-3 text-sub">{when(l.at)}</td>
                <td className="py-0.5 pr-3">
                  {l.rating === null ? (
                    <span className="text-sub">practice</span>
                  ) : (
                    RATING[l.rating]
                  )}
                </td>
                <td className="py-0.5 text-sub">
                  {l.scheduledDays === null
                    ? ""
                    : `next in ${l.scheduledDays}d`}
                </td>
              </tr>
            ))}
            {(card?.log.length ?? 0) === 0 && (
              <tr>
                <td className="py-1 text-sub">
                  no reviews yet: a card enters review once mastered at fade 2
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
