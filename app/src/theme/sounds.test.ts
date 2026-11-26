import { describe, expect, it } from "vitest";
import { devHandle } from "../dev/handle.ts";
import {
  CLICK_SETS,
  ERROR_SETS,
  playSound,
  SOUND_SETS,
  soundUrl,
} from "./sounds.ts";

describe("sounds", () => {
  it("has Monkeytype's 20 click and 4 error sets, every file bundled", () => {
    expect(CLICK_SETS).toHaveLength(20);
    expect(ERROR_SETS).toHaveLength(4);
    for (const set of SOUND_SETS) {
      expect(set.files.length).toBeGreaterThan(0);
      for (const f of set.files) {
        expect(soundUrl(set.id, f), `${set.id}/${f}`).toBeTruthy();
      }
    }
  });

  it("plays a random file of the set, and nothing when off or muted", () => {
    devHandle.sounds = [];
    playSound("click4", 0.5, () => 0.99);
    playSound("click4", 0.5, () => 0);
    playSound("off", 0.5);
    playSound("click4", 0);
    playSound("no-such-set", 0.5);
    expect(devHandle.sounds).toEqual(["click4/6.wav", "click4/1.wav"]);
  });
});
