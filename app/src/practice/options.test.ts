import { describe, expect, it } from "vitest";
import { DEFAULT_PRACTICE_OPTIONS, practiceOptions } from "./options.ts";

describe("practice options", () => {
  it("defaults: 10 s idle, 2 s hesitation, mastery 95% over 2 attempts", () => {
    expect(practiceOptions({})).toEqual(DEFAULT_PRACTICE_OPTIONS);
    expect(DEFAULT_PRACTICE_OPTIONS).toEqual({
      idleSec: 10,
      hesitationSec: 2,
      mastery: { minAccuracy: 0.95, window: 2 },
    });
  });

  it("reads saved values and ignores ones out of range", () => {
    expect(
      practiceOptions({
        practice: {
          idleSec: 30,
          hesitationSec: 1.5,
          mastery: { minAccuracy: 0.9, window: 3 },
        },
      }),
    ).toEqual({
      idleSec: 30,
      hesitationSec: 1.5,
      mastery: { minAccuracy: 0.9, window: 3 },
    });
    expect(
      practiceOptions({
        practice: { idleSec: -1, hesitationSec: "x", mastery: { window: 99 } },
      }),
    ).toEqual(DEFAULT_PRACTICE_OPTIONS);
  });
});
