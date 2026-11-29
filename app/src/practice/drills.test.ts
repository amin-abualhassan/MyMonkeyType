import { Rating } from "ts-fsrs";
import { describe, expect, it } from "vitest";
import type { AttemptRecord } from "../data/schema.ts";
import {
  drillSets,
  firstUnfinishedSet,
  itemProgress,
  mostMissed,
  setProgress,
  solidOverTime,
  toRedo,
} from "./drills.ts";
import {
  AWAY_LOOKUP_MS,
  causalRatingContexts,
  DEFAULT_DRILL_THRESHOLDS,
  DEFAULT_SR,
  deriveCards,
  isCleanRecall,
  rateAttempt,
  rateDrillAttempt,
  ratingContexts,
  srSettings,
  today,
  type RatingContext,
} from "./srs.ts";

const DAY = 86_400_000;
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
    id: o.id ?? `d${seq}`,
    snippetId: id,
    contentHash: "h",
    sessionId: null,
    startedAt: new Date(t - 5_000).toISOString(),
    finishedAt: new Date(t).toISOString(),
    completed: true,
    submittedWithMistakes: false,
    mistakesLeft: 0,
    fadeLevel: 3,
    fadeSeed: 1,
    mistakeMode: "strict",
    editorPresetId: "leetcode",
    usedPrefill: true,
    activeMs: 5_000,
    effectiveChars: 20,
    cpm: 240,
    wpm: 48,
    keystrokes: 20,
    contentKeystrokes: 20,
    correctKeystrokes: 20,
    accuracy: 1,
    backspaces: 0,
    pasteAttempts: 0,
    errors: [],
    hesitations: [],
    hints: [],
    timePerLine: [],
    firstKeyMs: 1_000,
    ...o,
  };
}

const ctx: RatingContext = {
  hesitationP25: null,
  hesitationP75: null,
  medianCpm: 200,
};
const t = DEFAULT_DRILL_THRESHOLDS;
const rate = (o: Partial<AttemptRecord>) =>
  rateDrillAttempt(attempt("x", T0, o), ctx, t);

describe("drill rating rule (D2.5), first match wins", () => {
  it("Again: reveal, any hint, slow start, a long pause, accuracy < 90%", () => {
    expect(rate({ revealed: true })).toBe(Rating.Again);
    expect(rate({ hints: [{ line: 0, col: 0, kind: "token" }] })).toBe(
      Rating.Again,
    );
    expect(rate({ firstKeyMs: t.againFirstKeyMs + 1 })).toBe(Rating.Again);
    expect(rate({ firstKeyMs: t.againFirstKeyMs })).not.toBe(Rating.Again);
    expect(
      rate({ hesitations: [{ line: 0, col: 1, ms: t.againHesitationMs + 1 }] }),
    ).toBe(Rating.Again);
    expect(
      rate({ hesitations: [{ line: 0, col: 1, ms: t.againHesitationMs }] }),
    ).not.toBe(Rating.Again);
    expect(rate({ accuracy: 0.8999 })).toBe(Rating.Again);
    expect(rate({ accuracy: 0.9 })).toBe(Rating.Hard);
    expect(rate({ completed: false })).toBe(Rating.Again);
  });

  it("Hard: accuracy < 98% or first key > 10 s", () => {
    expect(rate({ accuracy: 0.9799 })).toBe(Rating.Hard);
    expect(rate({ accuracy: 0.98 })).toBe(Rating.Good);
    expect(rate({ firstKeyMs: t.hardFirstKeyMs + 1 })).toBe(Rating.Hard);
    expect(rate({ firstKeyMs: t.hardFirstKeyMs })).toBe(Rating.Good);
  });

  it("Easy: 100%, first key < 3 s, speed at or above the drill median", () => {
    expect(rate({ firstKeyMs: t.easyFirstKeyMs - 1, cpm: 200 })).toBe(
      Rating.Easy,
    );
    expect(rate({ firstKeyMs: t.easyFirstKeyMs, cpm: 200 })).toBe(Rating.Good);
    expect(rate({ firstKeyMs: 500, cpm: 199 })).toBe(Rating.Good);
    expect(rate({ firstKeyMs: 500, accuracy: 0.99 })).toBe(Rating.Good);
    // no median yet: speed doesn't matter
    expect(
      rateDrillAttempt(
        attempt("x", T0, { firstKeyMs: 500, cpm: 1 }),
        { ...ctx, medianCpm: null },
        t,
      ),
    ).toBe(Rating.Easy);
  });

  it("thresholds come from settings, repaired field by field", () => {
    const s = srSettings({
      srs: { drillThresholds: { againFirstKeyMs: 20_000, hardAccuracy: 2 } },
    });
    expect(s.drillThresholds.againFirstKeyMs).toBe(20_000);
    expect(s.drillThresholds.hardAccuracy).toBe(t.hardAccuracy);
    expect(s.newDrillsPerDay).toBe(8);
    expect(srSettings({}).drillThresholds).toEqual(t);
  });

  it("time away from the window is a pause: over 30 s is Again (review finding)", () => {
    // a lookup in another window mid-drill used to leave no hesitation behind
    expect(rate({ firstKeyMs: 500, awayMs: AWAY_LOOKUP_MS + 1 })).toBe(
      Rating.Again,
    );
    expect(rate({ firstKeyMs: 500, awayMs: t.againHesitationMs })).toBe(
      Rating.Easy,
    );
    // under the ordinary rule too (recall-first problems)
    const plain = { hesitationP25: null, hesitationP75: null, medianCpm: null };
    expect(
      rateAttempt(attempt("x", T0, { awayMs: AWAY_LOOKUP_MS + 1 }), plain),
    ).toBe(Rating.Again);
    expect(rateAttempt(attempt("x", T0, { awayMs: 5_000 }), plain)).not.toBe(
      Rating.Again,
    );
  });

  it("a revealed answer is Again under the ordinary rule too", () => {
    expect(
      rateAttempt(attempt("x", T0, { revealed: true }), {
        hesitationP25: null,
        hesitationP75: null,
        medianCpm: null,
      }),
    ).toBe(Rating.Again);
  });
});

describe("clean recall", () => {
  it("98%+, no hints, no reveal, from memory", () => {
    expect(isCleanRecall(attempt("x", T0))).toBe(true);
    expect(isCleanRecall(attempt("x", T0, { accuracy: 0.97 }))).toBe(false);
    expect(isCleanRecall(attempt("x", T0, { revealed: true }))).toBe(false);
    expect(
      isCleanRecall(
        attempt("x", T0, { hints: [{ line: 0, col: 0, kind: "line" }] }),
      ),
    ).toBe(false);
    expect(isCleanRecall(attempt("x", T0, { fadeLevel: 0 }))).toBe(false);
    expect(isCleanRecall(attempt("x", T0, { completed: false }))).toBe(false);
  });

  it("more than 30 s in another window is looking it up, not a clean recall", () => {
    expect(
      isCleanRecall(attempt("x", T0, { awayMs: AWAY_LOOKUP_MS + 1 })),
    ).toBe(false);
    expect(isCleanRecall(attempt("x", T0, { awayMs: AWAY_LOOKUP_MS }))).toBe(
      true,
    );
  });
});

describe("your median for drills (review finding)", () => {
  // three fast copies (fade 0) and a revealed one must not set the bar
  const kindOf = () => "drill";
  const history = [
    attempt("a", T0, { cpm: 100 }),
    attempt("b", T0 + 1, { cpm: 120 }),
    attempt("c", T0 + 2, { cpm: 140 }),
    attempt("d", T0 + 3, { cpm: 900, fadeLevel: 0 }),
    attempt("e", T0 + 4, { cpm: 900, fadeLevel: 0 }),
    attempt("f", T0 + 5, { cpm: 900, fadeLevel: 0 }),
    attempt("g", T0 + 6, { cpm: 900, revealed: true }),
  ];

  it("counts recall attempts only, never a revealed one", () => {
    expect(ratingContexts(history, kindOf)("x").medianCpm).toBe(120);
    const next = attempt("z", T0 + 7, { id: "next" });
    expect(
      causalRatingContexts([...history, next], kindOf).get("next")!.medianCpm,
    ).toBe(120);
  });

  it("other kinds keep every whole attempt", () => {
    const other = () => "pattern";
    expect(ratingContexts(history, other)("x").medianCpm).toBe(900);
  });
});

describe("solid items and done sets (D2.5)", () => {
  it("solid after clean recalls on 2 different days, not twice in one day", () => {
    const h = [
      attempt("a", T0),
      attempt("a", T0 + 3_600_000),
      attempt("b", T0),
      attempt("b", T0 + DAY),
    ];
    const p = itemProgress(h, ["a", "b", "c"]);
    expect(p.get("a")!.solid).toBe(false);
    expect(p.get("a")!.cleanDays).toHaveLength(1);
    expect(p.get("b")!.solid).toBe(true);
    expect(p.get("b")!.solidAt).toBe(T0 + DAY);
    expect(p.get("c")).toMatchObject({ attempts: 0, solid: false });
  });

  it("misses and peeks never count as clean days", () => {
    const h = [
      attempt("a", T0, { accuracy: 0.8 }),
      attempt("a", T0 + DAY, { revealed: true }),
      attempt("a", T0 + 2 * DAY, { firstKeyMs: 40_000 }),
    ];
    const p = itemProgress(h, ["a"]).get("a")!;
    expect(p.misses).toBe(3);
    // a slow start is a miss (Again) but still a clean recall day
    expect(p.cleanDays).toHaveLength(1);
    expect(p.solid).toBe(false);
  });

  it("a set is done when every item is solid; the first unfinished set comes next", () => {
    const units = [
      { id: "s1.a", fileId: "s1", title: "A", kind: "drill", order: 0 },
      { id: "s1.b", fileId: "s1", title: "B", kind: "drill", order: 1 },
      { id: "s2.a", fileId: "s2", title: "C", kind: "drill", order: 2 },
      { id: "p", fileId: "p", title: "P", kind: "problem", order: 3 },
    ];
    const sets = drillSets(units, (f) => f.toUpperCase());
    expect(sets.map((s) => [s.id, s.title, s.items])).toEqual([
      ["s1", "S1", ["s1.a", "s1.b"]],
      ["s2", "S2", ["s2.a"]],
    ]);
    const solidBoth = [
      attempt("s1.a", T0),
      attempt("s1.a", T0 + DAY),
      attempt("s1.b", T0),
      attempt("s1.b", T0 + DAY),
    ];
    const half = itemProgress(solidBoth.slice(0, 3), ["s1.a", "s1.b", "s2.a"]);
    expect(setProgress(sets[0]!, half)).toMatchObject({
      items: 2,
      solid: 1,
      done: false,
      fresh: 0,
    });
    expect(firstUnfinishedSet(sets, half)!.id).toBe("s1");
    const all = itemProgress(solidBoth, ["s1.a", "s1.b", "s2.a"]);
    const s1 = setProgress(sets[0]!, all);
    expect(s1.done).toBe(true);
    expect(s1.lastPractisedAt).toBe(T0 + DAY);
    expect(s1.avgFirstKeyMs).toBe(1_000);
    expect(firstUnfinishedSet(sets, all)!.id).toBe("s2");
    expect(setProgress(sets[1]!, all)).toMatchObject({ done: false, fresh: 1 });
  });

  it("solid items over time and the most-missed drills", () => {
    const h = [
      attempt("a", T0 - 3 * DAY),
      attempt("a", T0 - 2 * DAY),
      attempt("b", T0 - 2 * DAY, { accuracy: 0.5 }),
      attempt("b", T0 - DAY, { accuracy: 0.5 }),
      attempt("c", T0 - DAY, { revealed: true }),
    ];
    const p = itemProgress(h, ["a", "b", "c"]);
    const series = solidOverTime(p, T0, 5);
    expect(series.map((x) => x.solid)).toEqual([0, 0, 1, 1, 1]);
    expect(mostMissed(p).map((x) => [x.id, x.misses])).toEqual([
      ["b", 2],
      ["c", 1],
    ]);
  });
});

describe("drills to redo first (the sheet's ✗)", () => {
  it("latest recall in the last 7 days rated Again; redone cleanly drops off", () => {
    const h = [
      attempt("a", T0 - DAY, { accuracy: 0.5 }),
      attempt("b", T0 - 2 * DAY, { revealed: true }),
      attempt("b", T0 - DAY),
      attempt("c", T0 - 8 * DAY, { accuracy: 0.5 }),
      attempt("d", T0 - 3 * DAY, { firstKeyMs: 31_000 }),
    ];
    expect(toRedo(h, ["a", "b", "c", "d"], T0)).toEqual(["a", "d"]);
  });
});

describe("drills in spaced repetition", () => {
  const UNITS = [
    { id: "dr", kind: "drill", recall: true },
    { id: "pr", kind: "problem" },
  ];

  it("a drill enters review at its first clean recall (no ladder)", () => {
    const h = [
      attempt("dr", T0, { accuracy: 0.9 }),
      attempt("dr", T0 + 60_000),
    ];
    const c = deriveCards(h, [], DEFAULT_SR, T0 + 120_000, UNITS).get("dr")!;
    expect(c.phase).toBe("review");
    expect(c.masteredAt).toBe(new Date(T0 + 60_000).toISOString());
    expect(c.drill).toBe(true);
    expect(c.log.map((l) => l.rating)).toEqual([Rating.Easy]);
  });

  it("later drill reviews follow the drill rule (a slow start is Again)", () => {
    const h = [
      attempt("dr", T0),
      attempt("dr", T0 + 5 * DAY, { firstKeyMs: 45_000 }),
    ];
    const c = deriveCards(h, [], DEFAULT_SR, T0 + 6 * DAY, UNITS).get("dr")!;
    expect(c.log.map((l) => l.rating)).toEqual([Rating.Easy, Rating.Again]);
    expect(c.lapses).toBe(1);
  });

  it("new drills have their own daily budget", () => {
    const now = T0 + 3_600_000;
    const h = [attempt("dr", T0), attempt("pr", T0, { fadeLevel: 0 })];
    const cards = deriveCards(h, [], DEFAULT_SR, now, UNITS);
    const td = today(cards, now, DEFAULT_SR);
    expect(td.newLeft).toBe(DEFAULT_SR.newPerDay - 1);
    expect(td.newDrillsLeft).toBe(DEFAULT_SR.newDrillsPerDay - 1);
  });
});
