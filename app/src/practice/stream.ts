/**
 * Sprints and symbol drills (docs/PLAN_PHASE2.md P2-4.1): the summary of a
 * stream and the comparison with earlier ones of the same source. Pure.
 */
import type { StreamSize } from "../content/filters.ts";
import {
  sprintRecordSchema,
  type AttemptRecord,
  type SprintRecord,
} from "../data/schema.ts";

export type StreamItemResult = { title: string; record: AttemptRecord };

export function streamSummary(s: {
  id: string;
  mode: "sprint" | "symbol-drill";
  source: string;
  sourceLabel: string;
  size: StreamSize;
  startedAt: number;
  finishedAt: number;
  items: readonly StreamItemResult[];
}): SprintRecord {
  const recs = s.items.map((i) => i.record);
  const activeMs = recs.reduce((n, r) => n + r.activeMs, 0);
  const chars = recs.reduce((n, r) => n + r.effectiveChars, 0);
  const content = recs.reduce((n, r) => n + r.contentKeystrokes, 0);
  const correct = recs.reduce((n, r) => n + r.correctKeystrokes, 0);
  return {
    v: 1,
    kind: "sprint",
    id: s.id,
    mode: s.mode,
    source: s.source,
    sourceLabel: s.sourceLabel,
    startedAt: new Date(s.startedAt || s.finishedAt).toISOString(),
    finishedAt: new Date(s.finishedAt).toISOString(),
    size: s.size,
    attemptIds: recs.map((r) => r.id),
    items: recs.length,
    activeMs: Math.round(activeMs),
    cpm: activeMs > 0 ? (chars / activeMs) * 60_000 : 0,
    accuracy: content > 0 ? correct / content : 1,
    errors: recs.reduce((n, r) => n + r.errors.length, 0),
  };
}

/** Sprint records stored in user.json (anything unreadable is skipped). */
export function readSprints(
  raw: readonly unknown[] | undefined,
): SprintRecord[] {
  const out: SprintRecord[] = [];
  for (const r of raw ?? []) {
    const p = sprintRecordSchema.safeParse(r);
    if (p.success) out.push(p.data);
  }
  return out;
}

/** Averages of the earlier streams of the same mode and source (null if none). */
export function previousStreams(
  raw: readonly unknown[],
  current: SprintRecord,
): { count: number; avgCpm: number; avgAccuracy: number } | null {
  const prev = readSprints(raw).filter(
    (r) =>
      r.id !== current.id &&
      r.mode === current.mode &&
      r.source === current.source &&
      r.items > 0,
  );
  if (prev.length === 0) return null;
  const mean = (f: (r: SprintRecord) => number) =>
    prev.reduce((n, r) => n + f(r), 0) / prev.length;
  return {
    count: prev.length,
    avgCpm: mean((r) => r.cpm),
    avgAccuracy: mean((r) => r.accuracy),
  };
}
