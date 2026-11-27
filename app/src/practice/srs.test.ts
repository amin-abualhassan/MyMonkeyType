import { Rating } from "ts-fsrs";
import { describe, expect, it } from "vitest";
import type { AttemptRecord } from "../data/schema.ts";
import {
  DEFAULT_SR,
  cardsAt,
  deriveCards,
  forecast,
  isRecallAttempt,
  rateAttempt,
  replayAll,
  srSettings,
  today,
  trueRetention,
  type RatingContext,
  type SrEvent,
} from "./srs.ts";

const DAY = 86_400_000;
// noon local time, so day boundaries are clear in any time zone
const T0 = new Date(2026, 9, 1, 12, 0, 0).getTime();

let seq = 0;
function attempt(
  id: string,
  t: number,
  o: Partial<AttemptRecord> = {},
): AttemptRecord {
  seq++;
  return {
    v: 1,
    id: o.id ?? `a${seq}`,
    snippetId: id,
    contentHash: "h",
    sessionId: null,
    startedAt: new Date(t - 30_000).toISOString(),
    finishedAt: new Date(t).toISOString(),
    completed: true,
    submittedWithMistakes: false,
    mistakesLeft: 0,
    fadeLevel: 0,
    fadeSeed: 1,
    mistakeMode: "strict",
    editorPresetId: "leetcode",
    usedPrefill: true,
    activeMs: 30_000,
    effectiveChars: 200,
    cpm: 400,
    wpm: 80,
    keystrokes: 200,
    contentKeystrokes: 200,
    correctKeystrokes: 200,
    accuracy: 1,
    backspaces: 0,
    pasteAttempts: 0,
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: [],
    ...o,
  };
}

/** The ladder to mastery at level 2: two clean attempts at fade 0, 1, 2. */
function ladder(id: string, start: number): AttemptRecord[] {
  return [0, 0, 1, 1, 2, 2].map((fade, i) =>
    attempt(id, start + i * 3_600_000, { fadeLevel: fade }),
  );
}

const UNITS = [
  { id: "s", kind: "problem" },
  { id: "t", kind: "problem" },
];
const ctx: RatingContext = {
  hesitationP25: 1,
  hesitationP75: 3,
  medianCpm: 300,
};
const hes = (n: number) =>
  Array.from({ length: n }, () => ({ line: 0, col: 0, ms: 3000 }));

describe("rating rules (P2-5.1): every threshold boundary", () => {
  const base = attempt("s", T0);
  const rate = (o: Partial<AttemptRecord>) =>
    rateAttempt({ ...base, ...o }, ctx);
  it("Again: incomplete, accuracy under 85%, 3+ hints", () => {
    expect(rate({ completed: false })).toBe(Rating.Again);
    expect(rate({ accuracy: 0.849 })).toBe(Rating.Again);
    expect(rate({ accuracy: 0.85 })).not.toBe(Rating.Again);
    const h = (n: number) =>
      Array.from({ length: n }, () => ({
        line: 0,
        col: 0,
        kind: "token" as const,
      }));
    expect(rate({ hints: h(3) })).toBe(Rating.Again);
    expect(rate({ hints: h(2) })).toBe(Rating.Hard);
    expect(rate({ hints: h(1) })).toBe(Rating.Hard);
  });
  it("Hard: accuracy under 95%, or hesitations above your 75th percentile", () => {
    expect(rate({ accuracy: 0.949 })).toBe(Rating.Hard);
    expect(rate({ accuracy: 0.95, hesitations: hes(2) })).toBe(Rating.Good);
    // 7 hesitations per 200 chars = 3.5 per 100 > p75 3
    expect(rate({ hesitations: hes(7) })).toBe(Rating.Hard);
    // exactly at p75 (6 per 200 = 3) is not above it
    expect(rate({ hesitations: hes(6) })).not.toBe(Rating.Hard);
  });
  it("Easy: 98%+, no hints, hesitations under p25, speed at or above the median", () => {
    expect(rate({ accuracy: 0.98 })).toBe(Rating.Easy);
    expect(rate({ accuracy: 0.979 })).toBe(Rating.Good);
    // 2 per 200 = 1 per 100: not under p25 = 1
    expect(rate({ hesitations: hes(2) })).toBe(Rating.Good);
    expect(rate({ hesitations: hes(1) })).toBe(Rating.Easy);
    expect(rate({ cpm: 300 })).toBe(Rating.Easy);
    expect(rate({ cpm: 299 })).toBe(Rating.Good);
  });
  it("thresholds are settings", () => {
    const t = { ...DEFAULT_SR.thresholds, againAccuracy: 0.9 };
    expect(rateAttempt({ ...base, accuracy: 0.89 }, ctx, t)).toBe(Rating.Again);
    expect(
      srSettings({ srs: { thresholds: { hardAccuracy: 0.9 } } }).thresholds
        .hardAccuracy,
    ).toBe(0.9);
    expect(srSettings({ srs: { retention: 5 } }).retention).toBe(0.9);
  });
});

describe("recall attempts", () => {
  it("lines 2+, other styles hiding 30%+, cloze medium+, never chunks or drills", () => {
    const a = (o: Partial<AttemptRecord>) =>
      isRecallAttempt({ fadeLevel: 0, ...o });
    expect(a({ fadeLevel: 1 })).toBe(false);
    expect(a({ fadeLevel: 2 })).toBe(true);
    expect(a({ fadeStyle: "identifiers", hiddenShare: 0.29 })).toBe(false);
    expect(a({ fadeStyle: "identifiers", hiddenShare: 0.3 })).toBe(true);
    const cloze = (density: "low" | "medium" | "high") => ({
      mode: "cloze" as const,
      cloze: { density, strategies: [], seed: 1, blanks: [] },
    });
    expect(a(cloze("low"))).toBe(false);
    expect(a(cloze("medium"))).toBe(true);
    expect(
      a({ fadeLevel: 3, mode: "chunk", chunk: { startLine: 0, endLine: 2 } }),
    ).toBe(false);
    expect(a({ fadeLevel: 3, mode: "symbol-drill" })).toBe(false);
  });
});

describe("deriveCards (P2-5.1)", () => {
  it("new, learning, then review from the mastery moment", () => {
    const h = ladder("s", T0);
    const at = (n: number) =>
      deriveCards(h.slice(0, n), [], DEFAULT_SR, T0 + DAY, UNITS);
    expect(at(0).get("s")!.state).toBe("new");
    expect(at(3).get("s")!.state).toBe("learning");
    expect(at(5).get("s")!.state).toBe("learning");
    const c = at(6).get("s")!;
    expect(c.state).toBe("review");
    expect(c.masteredAt).toBe(h[5]!.finishedAt);
    expect(c.log).toHaveLength(1);
    expect(c.log[0]!.attemptId).toBe(h[5]!.id);
    expect(c.reps).toBe(1);
    expect(c.due).toBeGreaterThan(Date.parse(h[5]!.finishedAt));
    expect(c.retrievability).toBeGreaterThan(0);
    expect(at(6).get("t")!.state).toBe("new");
  });

  it("replaying a fixed history gives a fixed result", () => {
    const h = [
      ...ladder("s", T0),
      attempt("s", T0 + 3 * DAY, { fadeLevel: 3, accuracy: 0.9 }),
      attempt("s", T0 + 10 * DAY, { fadeLevel: 3 }),
      attempt("s", T0 + 30 * DAY, { fadeLevel: 3, accuracy: 0.8 }),
    ];
    const a = deriveCards(h, [], DEFAULT_SR, T0 + 31 * DAY, UNITS).get("s")!;
    const b = deriveCards(
      [...h].reverse(),
      [],
      DEFAULT_SR,
      T0 + 31 * DAY,
      UNITS,
    ).get("s")!;
    expect(b).toEqual(a);
    expect(a.log.map((l) => l.rating)).toEqual([
      Rating.Easy,
      Rating.Hard,
      Rating.Easy,
      Rating.Again,
    ]);
    expect(a.lapses).toBe(1);
    expect(a.reps).toBe(4);
    // the same numbers every time (no fuzz)
    const again = deriveCards(h, [], DEFAULT_SR, T0 + 31 * DAY, UNITS).get(
      "s",
    )!;
    expect(again.due).toBe(a.due);
    expect(again.stability).toBe(a.stability);
  });

  it("only the first recall attempt of a day is a review (setting)", () => {
    const h = [
      ...ladder("s", T0),
      attempt("s", T0 + 3 * DAY, { fadeLevel: 3 }),
      attempt("s", T0 + 3 * DAY + 3_600_000, { fadeLevel: 3 }),
    ];
    const on = deriveCards(h, [], DEFAULT_SR, T0 + 4 * DAY, UNITS).get("s")!;
    expect(on.log.map((l) => l.rating === null)).toEqual([false, false, true]);
    expect(on.reps).toBe(2);
    const off = deriveCards(
      h,
      [],
      { ...DEFAULT_SR, firstReviewOfDayOnly: false },
      T0 + 4 * DAY,
      UNITS,
    ).get("s")!;
    expect(off.reps).toBe(3);
    // the mastery attempt was on day 0: a later recall that same day is practice too
    const same = deriveCards(
      [...ladder("s", T0), attempt("s", T0 + 6 * 3_600_000, { fadeLevel: 3 })],
      [],
      DEFAULT_SR,
      T0 + DAY,
      UNITS,
    ).get("s")!;
    expect(same.reps).toBe(1);
  });

  it("non-recall attempts in review are practice, not reviews", () => {
    const h = [
      ...ladder("s", T0),
      attempt("s", T0 + 3 * DAY, { fadeLevel: 0 }),
    ];
    expect(
      deriveCards(h, [], DEFAULT_SR, T0 + 4 * DAY, UNITS).get("s")!.reps,
    ).toBe(1);
  });

  it("events: bury until tomorrow, suspend and unsuspend, reset, forget mastery", () => {
    const h = ladder("s", T0);
    const ev = (type: SrEvent["type"], t: number): SrEvent => ({
      id: `${type}-${t}`,
      at: new Date(t).toISOString(),
      type,
      cardId: "s",
    });
    const at = (events: SrEvent[], now: number) =>
      deriveCards(h, events, DEFAULT_SR, now, UNITS).get("s")!;
    const bury = [ev("bury", T0 + DAY)];
    expect(at(bury, T0 + DAY + 1000).state).toBe("buried");
    expect(at(bury, T0 + 2 * DAY).state).toBe("review");
    const sus = [ev("suspend", T0 + DAY)];
    expect(at(sus, T0 + 2 * DAY).state).toBe("suspended");
    expect(
      at([...sus, ev("unsuspend", T0 + DAY + 5)], T0 + 2 * DAY).state,
    ).toBe("review");
    // reset: back to new; the next mastery-counting attempt re-enters review
    const reset = at([ev("reset", T0 + DAY)], T0 + 2 * DAY);
    expect(reset.state).toBe("new");
    expect(reset.log).toEqual([]);
    const after = deriveCards(
      [...h, attempt("s", T0 + 2 * DAY, { fadeLevel: 2 })],
      [ev("reset", T0 + DAY)],
      DEFAULT_SR,
      T0 + 3 * DAY,
      UNITS,
    ).get("s")!;
    expect(after.state).toBe("review");
    // ...but a chunk, a cloze or a copy-typed (fade 0) attempt doesn't
    const notRecall = deriveCards(
      [
        ...h,
        attempt("s", T0 + 2 * DAY, {
          mode: "chunk",
          chunk: { startLine: 0, endLine: 2 },
          fadeLevel: 0,
          accuracy: 0.5,
        }),
        attempt("s", T0 + 2 * DAY + 1000, {
          mode: "cloze",
          fadeLevel: 0,
          cloze: { density: "low", strategies: ["api"], seed: 1, blanks: [] },
        }),
        attempt("s", T0 + 2 * DAY + 2000, { fadeLevel: 0 }),
      ],
      [ev("reset", T0 + DAY)],
      DEFAULT_SR,
      T0 + 3 * DAY,
      UNITS,
    ).get("s")!;
    expect(notRecall.state).toBe("learning");
    expect(notRecall.log).toEqual([]);
    // forget mastery: the ladder starts over too
    const forgot = deriveCards(
      [...h, attempt("s", T0 + 2 * DAY, { fadeLevel: 2 })],
      [ev("forget-mastery", T0 + DAY)],
      DEFAULT_SR,
      T0 + 3 * DAY,
      UNITS,
    ).get("s")!;
    expect(forgot.state).toBe("learning");
  });

  it("a review keeps its rating whatever you practise later (causal context)", () => {
    const review = attempt("s", T0 + 3 * DAY, {
      fadeLevel: 2,
      cpm: 400,
      hesitations: [],
    });
    const h = [...ladder("s", T0), review];
    const rated = (history: AttemptRecord[]) =>
      deriveCards(history, [], DEFAULT_SR, T0 + 40 * DAY, UNITS)
        .get("s")!
        .log.find((l) => l.attemptId === review.id)!;
    const before = rated(h);
    // later: many fast attempts full of hesitations on another unit of the
    // same kind (they move your percentiles and your median speed)
    const later = Array.from({ length: 12 }, (_, i) =>
      attempt("t", T0 + 10 * DAY + i * 3_600_000, {
        cpm: 2000,
        hesitations: Array.from({ length: 30 }, (_, k) => ({
          line: 0,
          col: k,
          ms: 3000,
        })),
      }),
    );
    const after = rated([...h, ...later]);
    expect(after.rating).toBe(before.rating);
    expect(after.scheduledDays).toBe(before.scheduledDays);
  });

  it("today, the forecast and true retention", () => {
    const h = [
      ...ladder("s", T0),
      attempt("s", T0 + 3 * DAY, { fadeLevel: 3, accuracy: 0.7 }),
      ...ladder("t", T0 + 20 * DAY).slice(0, 2),
    ];
    const now = T0 + 20 * DAY + 6 * 3_600_000;
    const cards = deriveCards(h, [], DEFAULT_SR, now, UNITS);
    const td = today(cards, now, DEFAULT_SR);
    expect(td.due).toEqual(["s"]);
    expect(td.newLeft).toBe(DEFAULT_SR.newPerDay - 1);
    // a sprint item, a drill, a chunk or a cloze of an unseen unit doesn't
    // use up the new-card budget (review finding)
    const units3 = [...UNITS, { id: "u", kind: "idiom" }];
    const touched = deriveCards(
      [
        ...h,
        attempt("u", now - 60_000, { mode: "sprint", sprintId: "sp" }),
        attempt("u", now - 50_000, {
          mode: "cloze",
          cloze: { density: "low", strategies: ["api"], seed: 1, blanks: [] },
        }),
      ],
      [],
      DEFAULT_SR,
      now,
      units3,
    );
    expect(today(touched, now, DEFAULT_SR).newLeft).toBe(
      DEFAULT_SR.newPerDay - 1,
    );
    const typed = deriveCards(
      [...h, attempt("u", now - 40_000)],
      [],
      DEFAULT_SR,
      now,
      units3,
    );
    expect(today(typed, now, DEFAULT_SR).newLeft).toBe(
      DEFAULT_SR.newPerDay - 2,
    );
    const f = forecast(cards, now);
    expect(f[0]).toBe(1);
    const r = trueRetention(cards, now, null);
    expect(r.reviews).toBe(2);
    expect(r.retention).toBe(0.5);
  });

  it("replays 5,000 attempts in under 200 ms (and the clock part is cheap)", () => {
    const units = Array.from({ length: 250 }, (_, i) => ({
      id: `u${i}`,
      kind: "problem",
    }));
    const h: AttemptRecord[] = [];
    for (let i = 0; i < 5000; i++) {
      h.push(
        attempt(`u${i % 250}`, T0 + i * 3_600_000, {
          fadeLevel: Math.min(3, Math.floor(i / 250)),
          accuracy: 0.9 + ((i * 7) % 10) / 100,
        }),
      );
    }
    const t0 = performance.now();
    const bases = replayAll(h, [], DEFAULT_SR, units);
    const t1 = performance.now();
    const cards = cardsAt(bases, T0 + 300 * DAY, DEFAULT_SR);
    const t2 = performance.now();
    expect(cards.size).toBe(250);
    expect(t1 - t0).toBeLessThan(200);
    expect(t2 - t1).toBeLessThan(50);
  });
});
