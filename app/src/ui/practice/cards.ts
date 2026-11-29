/**
 * Spaced-repetition cards in the UI (docs/PLAN_PHASE2.md P2-5): the replay is
 * memoised on history, events and settings; the clock-dependent part (due,
 * retrievability, burying) is computed when it is read.
 */
import { useMemo } from "react";
import { useContent } from "../../content/store.ts";
import { updateUser, useData } from "../../data/store.ts";
import {
  cardAt,
  readEvents,
  replayAll,
  scheduler,
  srSettings,
  type CardBase,
  type DerivedCard,
  type SrEvent,
  type SrEventType,
  type SrSettings,
} from "../../practice/srs.ts";
import { usePracticeOptions } from "./selection.ts";

export function useSrSettings(): SrSettings {
  const settings = useData((s) => s.user.settings);
  return useMemo(() => srSettings(settings), [settings]);
}

export function useSrEvents(): SrEvent[] {
  const raw = useData((s) => s.user.srEvents);
  return useMemo(() => readEvents(raw), [raw]);
}

export type CardLookup = {
  bases: ReadonlyMap<string, CardBase>;
  /** the card now (reads the clock when called, never during render) */
  card: (id: string) => DerivedCard | null;
  all: () => Map<string, DerivedCard>;
};

export function useCards(): CardLookup {
  const attempts = useData((s) => s.attempts);
  const snippets = useContent((s) => s.snippets);
  const events = useSrEvents();
  const settings = useSrSettings();
  const mastery = usePracticeOptions().mastery;
  return useMemo(() => {
    const bases = replayAll(
      attempts,
      events,
      settings,
      snippets.map((s) => ({
        id: s.id,
        kind: s.kind,
        recall: s.recall === true,
      })),
      mastery,
    );
    const f = scheduler(settings);
    return {
      bases,
      card: (id) => {
        const b = bases.get(id);
        return b ? cardAt(b, Date.now(), f) : null;
      },
      all: () => {
        const now = Date.now();
        return new Map([...bases].map(([id, b]) => [id, cardAt(b, now, f)]));
      },
    };
  }, [attempts, snippets, events, settings, mastery]);
}

/** P2-5.2: a card action, stored as an event in user.json. */
export function addCardEvent(cardId: string, type: SrEventType): void {
  const e: SrEvent = {
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    type,
    cardId,
  };
  updateUser((u) => ({ ...u, srEvents: [...(u.srEvents ?? []), e] }));
}

/** Undo a card action: the event is removed. */
export function undoCardEvent(id: string): void {
  updateUser((u) => ({
    ...u,
    srEvents: (u.srEvents ?? []).filter(
      (e) => (e as { id?: string }).id !== id,
    ),
  }));
}

/** Attempts after the snippet's last "forget mastery" (the lines ladder starts over). */
export function sinceForget<T extends { finishedAt: string }>(
  attempts: readonly T[],
  events: readonly SrEvent[],
  id: string,
): T[] {
  const forgot = events
    .filter((e) => e.cardId === id && e.type === "forget-mastery")
    .map((e) => e.at)
    .sort()
    .at(-1);
  return forgot ? attempts.filter((a) => a.finishedAt > forgot) : [...attempts];
}
