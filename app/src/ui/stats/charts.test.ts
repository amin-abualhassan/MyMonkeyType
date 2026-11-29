import { describe, expect, it } from "vitest";
import { countAxisMax, yDomain } from "./charts.tsx";

describe("yDomain", () => {
  it("uses the data's range, or the fixed bounds", () => {
    expect(yDomain([3, 7, 5])).toEqual([3, 7]);
    expect(yDomain([0.8, 0.9], undefined, 1)).toEqual([0.8, 1]);
  });

  it("gives a flat series room, so ticks differ and the line is inside", () => {
    const [lo, hi] = yDomain([145]);
    expect(lo).toBeLessThan(145);
    expect(hi).toBeGreaterThan(145);
    // accuracy 100% every day, capped at 1: room below only
    const [alo, ahi] = yDomain([1, 1], undefined, 1);
    expect(ahi).toBe(1);
    expect(alo).toBeLessThan(1);
  });
});

describe("countAxisMax", () => {
  it("an even whole top, at least 2, so every tick is whole", () => {
    expect(countAxisMax([0, 0, 0])).toBe(2);
    expect(countAxisMax([])).toBe(2);
    expect(countAxisMax([1, 3])).toBe(4);
    expect(countAxisMax([0, 6])).toBe(6);
    for (const ys of [[0], [5], [7, 2], [12]]) {
      const top = countAxisMax(ys);
      expect(Number.isInteger(top / 2)).toBe(true);
      expect(top).toBeGreaterThanOrEqual(Math.max(...ys));
    }
  });
});
