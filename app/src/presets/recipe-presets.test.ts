/**
 * Recipes are the fourth preset kind (docs/PLAN_PHASE2.md P2-6): the same
 * operations as the other kinds (save as, overwrite, rename, duplicate,
 * delete, set default, export/import), kept apart from Phase 1's
 * PRESET_KINDS so Phase 1's tests stay as they were.
 */
import { describe, expect, it } from "vitest";
import { parseDeck } from "../content/decks.ts";
import {
  BUILTIN_RECIPES,
  moveStep,
  NEW_STEP,
  type RecipeData,
} from "../practice/recipes.ts";
import {
  allPresets,
  ALL_KINDS,
  BUILTINS,
  defaultPresetId,
  duplicate,
  EMPTY_STORE,
  exportPreset,
  findPreset,
  importPreset,
  overwrite,
  PresetError,
  presetStoreFromUser,
  remove,
  rename,
  saveAs,
  setDefault,
  unreadablePresets,
} from "./presets.ts";

const kind = "recipe" as const;
const DATA: RecipeData = {
  description: "two steps",
  steps: [
    { ...NEW_STEP, mode: "sprint", size: { kind: "seconds", n: 30 } },
    { ...NEW_STEP, mode: "due-reviews", size: { kind: "count", n: 20 } },
  ],
};

describe("recipe presets", () => {
  const builtin = BUILTINS[kind][0]!;

  it("the four built-ins exist, Daily is the default, and they are read-only", () => {
    expect(ALL_KINDS).toContain("recipe");
    expect(BUILTINS[kind].map((r) => r.id)).toEqual(
      BUILTIN_RECIPES.map((r) => r.id),
    );
    expect(BUILTINS[kind].map((r) => r.name)).toEqual([
      "Daily",
      "Warm-up (10 min)",
      "Deep dive",
      "Interview mode",
    ]);
    expect(defaultPresetId(EMPTY_STORE, kind)).toBe("daily");
    expect(() => overwrite(EMPTY_STORE, kind, builtin.id, DATA)).toThrow(
      PresetError,
    );
    expect(() => rename(EMPTY_STORE, kind, builtin.id, "x")).toThrow(
      /read-only/,
    );
    expect(() => remove(EMPTY_STORE, kind, builtin.id)).toThrow(/read-only/);
  });

  it("save as, overwrite, rename, duplicate, delete, set default", () => {
    const a = saveAs(EMPTY_STORE, kind, "Evening", DATA);
    expect(a.id).toBe("my-evening");
    expect(findPreset(a.store, kind, a.id)!.data).toEqual(DATA);
    expect(() =>
      saveAs(EMPTY_STORE, kind, "bad", { steps: [] } as never),
    ).toThrow();

    const changed: RecipeData = { steps: [DATA.steps[1]!] };
    const b = overwrite(a.store, kind, a.id, changed);
    expect(findPreset(b, kind, a.id)!.data).toEqual(changed);

    const c = rename(b, kind, a.id, "Late");
    expect(findPreset(c, kind, a.id)!.name).toBe("Late");

    const d = duplicate(c, kind, "daily");
    const copy = findPreset(d.store, kind, d.id)!;
    expect(copy.name).toBe("Daily copy");
    expect(copy.builtIn).toBe(false);
    expect(copy.data).toEqual(builtin.data);

    const e = setDefault(d.store, kind, d.id);
    expect(defaultPresetId(e, kind)).toBe(d.id);
    const f = remove(e, kind, d.id);
    expect(findPreset(f, kind, d.id)).toBeUndefined();
    expect(defaultPresetId(f, kind)).toBe("daily");
    // the other kinds are untouched
    expect(f.presets.practice).toEqual(EMPTY_STORE.presets.practice);
  });

  it("export / import as JSON, and never into another kind", () => {
    const { store, id } = saveAs(EMPTY_STORE, kind, "Shared", DATA);
    const json = exportPreset(kind, findPreset(store, kind, id)!);
    const imported = importPreset(store, kind, json);
    const p = findPreset(imported.store, kind, imported.id)!;
    expect(p.name).toBe("Shared (2)");
    expect(p.data).toEqual(DATA);
    expect(() => importPreset(EMPTY_STORE, "practice", json)).toThrow(
      /recipe preset/,
    );
  });

  it("user.json round trip keeps valid recipes, drops broken ones, and a Phase 1 user.json has none", () => {
    const { store } = saveAs(EMPTY_STORE, kind, "Keep", DATA);
    const user = {
      presets: {
        ...store.presets,
        recipe: [
          ...(store.presets.recipe ?? []),
          { id: "x", name: "Broken", data: { steps: "no" } },
        ],
      },
      defaults: { ...store.defaults, recipe: "my-keep" },
    };
    const back = presetStoreFromUser(user as never);
    const names = allPresets(back, kind).map((p) => p.name);
    expect(names).toContain("Keep");
    expect(names).not.toContain("Broken");
    expect(defaultPresetId(back, kind)).toBe("my-keep");
    expect(unreadablePresets(user as never).recipe?.length).toBe(1);

    const phase1 = presetStoreFromUser({
      presets: { editor: [], appearance: [], practice: [] },
      defaults: { editor: null, appearance: null, practice: null },
    });
    expect(allPresets(phase1, kind).map((p) => p.id)).toEqual([
      "daily",
      "warm-up",
      "deep-dive",
      "interview",
    ]);
  });
});

describe("recipe files (content/decks, type: recipe)", () => {
  it("reads steps: mode, source, size, fade, options, skip-if-empty", () => {
    const { deck, recipe, problems } = parseDeck(
      [
        "type: recipe",
        "name: Evening",
        "description: short",
        "steps:",
        "  - mode: sprint",
        "    source: {kind: idiom, lines: -6}",
        "    size: 45s",
        "    fade: 0",
        "  - mode: due-reviews",
        "    size: 30",
        "  - mode: cloze",
        "    source: preset:graphs",
        "    fade: first-letters",
        "    options: {mistakes: strict}",
        "    skip-if-empty: false",
        "",
      ].join("\n"),
      "decks/evening.yaml",
    );
    expect(problems).toEqual([]);
    expect(deck).toBeNull();
    expect(recipe!.id).toBe("recipe-evening");
    expect(recipe!.name).toBe("Evening");
    expect(recipe!.builtIn).toBe(true);
    const [a, b, c] = recipe!.data.steps;
    expect(a).toMatchObject({
      mode: "sprint",
      source: "q:kind=idiom&lines=-6",
      size: { kind: "seconds", n: 45 },
      fade: { style: "lines", level: 0 },
      skipIfEmpty: true,
    });
    expect(b).toMatchObject({
      mode: "due-reviews",
      source: "auto",
      size: { kind: "count", n: 30 },
      fade: { style: "lines", level: "auto" },
    });
    expect(c).toMatchObject({
      mode: "cloze",
      source: "preset:graphs",
      fade: { style: "first-letters", level: "auto" },
      options: "mistakes=strict",
      skipIfEmpty: false,
    });
  });

  it.each([
    ["type: recipe\nsteps:\n  - mode: sprint", "needs a 'name'"],
    ["type: recipe\nname: A", "needs 'steps'"],
    ["type: recipe\nname: A\nsteps:\n  - mode: dance", "mode is one of"],
    [
      "type: recipe\nname: A\nsteps:\n  - mode: sprint\n    size: soon",
      "size is a count",
    ],
    [
      "type: recipe\nname: A\nsteps:\n  - mode: sprint\n    fade: 9",
      "fade is auto",
    ],
    [
      "type: recipe\nname: A\nsteps:\n  - mode: sprint\n    colour: red",
      "unknown key 'colour'",
    ],
    [
      "type: recipe\nname: A\nsteps:\n  - mode: sprint\n    source: {topics: [graph]}",
      "unknown setup key 'topics'",
    ],
    [
      "type: recipe\nname: A\nbogus: 1\nsteps:\n  - mode: sprint",
      "unknown recipe key",
    ],
    ["type: playlist\nname: A", "'type' is 'practice'"],
  ])("reports %j", (text, message) => {
    const { recipe, problems } = parseDeck(text, "decks/x.yaml");
    expect(recipe ?? null).toBeNull();
    expect(problems.map((p) => p.message).join("\n")).toContain(message);
  });
});

describe("recipe files: sizes", () => {
  it("a step can go up to today's limit", () => {
    const { recipe, problems } = parseDeck(
      [
        "type: recipe",
        "name: Limits",
        "steps:",
        "  - mode: due-reviews",
        "    size: limit",
        "",
      ].join("\n"),
      "decks/limits.yaml",
    );
    expect(problems).toEqual([]);
    expect(recipe!.data.steps[0]!.size).toEqual({ kind: "limit", n: 0 });
  });
});

describe("recipe editor: reordering steps", () => {
  it("moves a step up or down, and ignores moves past the ends", () => {
    expect(moveStep(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveStep(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
    expect(moveStep(["a", "b", "c"], 1, 0)).toEqual(["b", "a", "c"]);
    expect(moveStep(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
    expect(moveStep(["a", "b", "c"], 2, 3)).toEqual(["a", "b", "c"]);
  });
});
