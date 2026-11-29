/**
 * Phase 2.5 drill progress (D2.5, D4.3), derived from history. Pure.
 *
 * - a clean recall: completed, 98%+, no hints, no reveal, from memory;
 * - an item is **solid** after clean recalls on 2 different (local) days;
 * - a set (one drill file) is **done** when every item in it is solid;
 * - an item is **to redo** when its latest recall in the last 7 days was
 *   rated Again by the drill rule (wrong, stuck, or peeked: the sheet's ✗).
 */
import { Rating } from "ts-fsrs";
import type { AttemptRecord } from "../data/schema.ts";
import {
  DEFAULT_DRILL_THRESHOLDS,
  isCleanRecall,
  isRecallAttempt,
  localDay,
  rateDrillAttempt,
  type DerivedCard,
  type DrillThresholds,
} from "./srs.ts";
import { isSnippetAttempt } from "./attempt-kinds.ts";

/** Clean recalls on this many different days make an item solid. */
export const SOLID_DAYS = 2;
/** "Redo your ✗ drills first": misses this recent. */
export const REDO_DAYS = 7;

const DAY = 24 * 60 * 60 * 1000;

export type DrillUnit = {
  id: string;
  fileId: string;
  title: string;
  kind: string;
  order: number;
  drillType?: string | null;
};

export type ItemProgress = {
  id: string;
  attempts: number;
  /** local days with a clean recall, oldest first */
  cleanDays: string[];
  solid: boolean;
  /** when it became solid (the second clean day's attempt), ms */
  solidAt: number | null;
  lastPractisedAt: number | null;
  /** recall attempts rated Again (wrong, stuck, peeked) */
  misses: number;
  /** ms to the first key of each recall attempt that recorded it */
  firstKeyMs: number[];
};

type Attempt = Pick<
  AttemptRecord,
  | "snippetId"
  | "finishedAt"
  | "completed"
  | "accuracy"
  | "hints"
  | "hesitations"
  | "effectiveChars"
  | "cpm"
  | "fadeLevel"
> &
  Partial<
    Pick<
      AttemptRecord,
      | "revealed"
      | "firstKeyMs"
      | "mode"
      | "chunk"
      | "fadeStyle"
      | "hiddenShare"
      | "cloze"
    >
  >;

const isAgain = (a: Attempt, t: DrillThresholds) =>
  rateDrillAttempt(
    a,
    { hesitationP25: null, hesitationP75: null, medianCpm: null },
    t,
  ) === Rating.Again;

/** Progress of each given item from history (attempts in any order). */
export function itemProgress(
  history: readonly Attempt[],
  ids: readonly string[],
  t: DrillThresholds = DEFAULT_DRILL_THRESHOLDS,
): Map<string, ItemProgress> {
  const want = new Set(ids);
  const out = new Map<string, ItemProgress>(
    ids.map((id) => [
      id,
      {
        id,
        attempts: 0,
        cleanDays: [],
        solid: false,
        solidAt: null,
        lastPractisedAt: null,
        misses: 0,
        firstKeyMs: [],
      },
    ]),
  );
  const ordered = history
    .filter((a) => want.has(a.snippetId) && isSnippetAttempt(a))
    .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const a of ordered) {
    const p = out.get(a.snippetId)!;
    const at = Date.parse(a.finishedAt);
    p.attempts++;
    p.lastPractisedAt = at;
    if (!isRecallAttempt(a)) continue;
    if (a.firstKeyMs !== undefined) p.firstKeyMs.push(a.firstKeyMs);
    if (isAgain(a, t)) p.misses++;
    if (isCleanRecall(a)) {
      const day = localDay(at);
      if (!p.cleanDays.includes(day)) {
        p.cleanDays.push(day);
        if (p.cleanDays.length === SOLID_DAYS) {
          p.solid = true;
          p.solidAt = at;
        }
      }
    }
  }
  return out;
}

/**
 * Items whose latest recall within the last `days` was rated Again: the ones
 * to redo first (most recent miss first).
 */
export function toRedo(
  history: readonly Attempt[],
  ids: readonly string[],
  now: number,
  t: DrillThresholds = DEFAULT_DRILL_THRESHOLDS,
  days = REDO_DAYS,
): string[] {
  const want = new Set(ids);
  const latest = new Map<string, Attempt>();
  for (const a of history) {
    if (!want.has(a.snippetId) || !isRecallAttempt(a)) continue;
    if (!isSnippetAttempt(a)) continue;
    const prev = latest.get(a.snippetId);
    if (!prev || a.finishedAt > prev.finishedAt) latest.set(a.snippetId, a);
  }
  return [...latest.values()]
    .filter(
      (a) => now - Date.parse(a.finishedAt) <= days * DAY && isAgain(a, t),
    )
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))
    .map((a) => a.snippetId);
}

export type DrillSet = {
  /** the drill file's id */
  id: string;
  title: string;
  order: number;
  /** item unit ids, in file order */
  items: string[];
};

/** Drill sets in curriculum order (one per drill file). */
export function drillSets(
  units: readonly DrillUnit[],
  titleOf: (fileId: string) => string = (f) => f,
): DrillSet[] {
  const sets = new Map<string, DrillSet>();
  for (const u of [...units].sort((a, b) => a.order - b.order)) {
    if (u.kind !== "drill") continue;
    let s = sets.get(u.fileId);
    if (!s) {
      s = { id: u.fileId, title: titleOf(u.fileId), order: u.order, items: [] };
      sets.set(u.fileId, s);
    }
    s.items.push(u.id);
  }
  return [...sets.values()];
}

export type SetProgress = {
  set: DrillSet;
  items: number;
  solid: number;
  done: boolean;
  /** items never practised */
  fresh: number;
  lastPractisedAt: number | null;
  /** review cards due now */
  due: number;
  /** average ms to the first key over the set's recall attempts */
  avgFirstKeyMs: number | null;
};

export function setProgress(
  set: DrillSet,
  items: ReadonlyMap<string, ItemProgress>,
  card: (id: string) => DerivedCard | null = () => null,
  now = Date.now(),
): SetProgress {
  let solid = 0;
  let fresh = 0;
  let last: number | null = null;
  let due = 0;
  const keys: number[] = [];
  for (const id of set.items) {
    const p = items.get(id);
    if (p?.solid) solid++;
    if (!p || p.attempts === 0) fresh++;
    if (p?.lastPractisedAt != null)
      last =
        last === null ? p.lastPractisedAt : Math.max(last, p.lastPractisedAt);
    keys.push(...(p?.firstKeyMs ?? []));
    const c = card(id);
    if (c && c.state === "review" && c.due !== null && c.due <= now) due++;
  }
  return {
    set,
    items: set.items.length,
    solid,
    done: set.items.length > 0 && solid === set.items.length,
    fresh,
    lastPractisedAt: last,
    due,
    avgFirstKeyMs: keys.length
      ? keys.reduce((n, k) => n + k, 0) / keys.length
      : null,
  };
}

/** The first set in curriculum order that is not done (D4.1's new drills). */
export function firstUnfinishedSet(
  sets: readonly DrillSet[],
  items: ReadonlyMap<string, ItemProgress>,
): DrillSet | null {
  return (
    sets.find((s) => !s.items.every((id) => items.get(id)?.solid ?? false)) ??
    null
  );
}

/** Solid items over time: the count at the end of each of the last `days` local days. */
export function solidOverTime(
  items: ReadonlyMap<string, ItemProgress>,
  now: number,
  days = 30,
): { day: string; solid: number }[] {
  const d = new Date(now);
  const out: { day: string; solid: number }[] = [];
  const solidAts = [...items.values()]
    .map((p) => p.solidAt)
    .filter((x): x is number => x !== null);
  for (let i = days - 1; i >= 0; i--) {
    const end = new Date(
      d.getFullYear(),
      d.getMonth(),
      d.getDate() - i + 1,
    ).getTime();
    out.push({
      day: localDay(end - 1),
      solid: solidAts.filter((t) => t < end).length,
    });
  }
  return out;
}

/** Drills with the most misses (Again-rated recalls), most first. */
export function mostMissed(
  items: ReadonlyMap<string, ItemProgress>,
  n = 10,
): ItemProgress[] {
  return [...items.values()]
    .filter((p) => p.misses > 0)
    .sort((a, b) => b.misses - a.misses || a.id.localeCompare(b.id))
    .slice(0, n);
}
