import { describe, expect, it } from "vitest";
import { DEFAULT_SESSION } from "../content/filters.ts";
import { decodeSetup, withSetup } from "../content/setup-url.ts";
import {
  BUILTINS,
  PHASE2_QUICK_PICKS,
  QUICK_PICKS,
  EMPTY_STORE,
  findPreset,
  saveAs,
} from "../presets/presets.ts";
import {
  DEFAULT_MODES,
  readModeDefaults,
  withModeDefaults,
} from "./mode-defaults.ts";

describe("mode defaults (Settings → fill in the blanks / sprints / symbol drills)", () => {
  it("nothing saved: the built-in defaults", () => {
    expect(readModeDefaults(undefined)).toEqual(DEFAULT_MODES);
    expect(readModeDefaults("junk")).toEqual(DEFAULT_MODES);
  });

  it("reads each field, and falls back field by field", () => {
    const d = readModeDefaults({
      cloze: {
        strategies: ["api", "nope"],
        density: "high",
        showLength: false,
      },
      sprint: { kind: "items", n: 25 },
      drillSize: { kind: "seconds", n: 0 },
      drill: { realShare: 0.5, k: 99 },
    });
    expect(d.cloze).toEqual({
      strategies: ["api"],
      density: "high",
      showLength: false,
    });
    expect(d.sprint).toEqual({ kind: "items", n: 25 });
    expect(d.drillSize).toEqual(DEFAULT_MODES.drillSize);
    expect(d.drill).toEqual({ realShare: 0.5, k: DEFAULT_MODES.drill.k });
    // no strategy left: all of them
    expect(
      readModeDefaults({ cloze: { strategies: [] } }).cloze.strategies,
    ).toEqual(DEFAULT_MODES.cloze.strategies);
  });

  it("fill in only what the session leaves out, for its own mode", () => {
    const d = readModeDefaults({
      cloze: { strategies: ["returns"], density: "low", showLength: true },
      sprint: { kind: "seconds", n: 30 },
      drillSize: { kind: "items", n: 10 },
      drill: { realShare: 0.2, k: 4 },
    });
    const cloze = withModeDefaults(
      { ...DEFAULT_SESSION, practiceMode: "cloze" },
      d,
    );
    expect(cloze.cloze).toEqual(d.cloze);
    expect(cloze.stream).toBeUndefined();
    const own = withModeDefaults(
      decodeSetup(new URLSearchParams("pmode=cloze&density=high")).session,
      d,
    );
    expect(own.cloze!.density).toBe("high");
    expect(
      withModeDefaults({ ...DEFAULT_SESSION, practiceMode: "sprint" }, d)
        .stream,
    ).toEqual({ kind: "seconds", n: 30 });
    const drill = withModeDefaults(
      { ...DEFAULT_SESSION, practiceMode: "symbol-drill" },
      d,
    );
    expect(drill.stream).toEqual({ kind: "items", n: 10 });
    expect(drill.drill).toEqual({ realShare: 0.2, k: 4 });
    // whole snippets are left alone
    expect(withModeDefaults(DEFAULT_SESSION, d)).toEqual(DEFAULT_SESSION);
  });
});

describe("Phase 2 quick picks", () => {
  it("come after Phase 1's, are valid practice presets and survive the URL", () => {
    expect(BUILTINS.practice.map((p) => p.id)).toEqual([
      ...QUICK_PICKS.map((p) => p.id),
      "symbol-drill",
      "cloze-review",
    ]);
    for (const p of PHASE2_QUICK_PICKS) {
      // saving validates the data against the practice preset schema
      const saved = saveAs(EMPTY_STORE, "practice", p.name, p.data);
      expect(findPreset(saved.store, "practice", saved.id)!.data).toEqual(
        p.data,
      );
      const back = decodeSetup(withSetup(new URLSearchParams(), p.data.setup));
      expect(back.session.practiceMode).toBe(p.data.setup.session.practiceMode);
    }
    const review = PHASE2_QUICK_PICKS.find((p) => p.id === "cloze-review")!;
    expect(review.data.setup.filters.srState).toEqual({
      values: { review: "include" },
      mode: "any",
    });
    expect(review.data.setup.sort).toBe("due");
  });
});
