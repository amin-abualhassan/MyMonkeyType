import { describe, expect, it } from "vitest";
import { DEFAULT_SETUP } from "../content/filters.ts";
import { builtinEditorPreset } from "../editor/behavior.ts";
import {
  allPresets,
  BUILTINS,
  defaultPresetId,
  duplicate,
  EMPTY_STORE,
  exportPreset,
  findPreset,
  importPreset,
  MONKEYTYPE_APPEARANCE,
  overwrite,
  PRESET_KINDS,
  PresetError,
  presetStoreFromUser,
  QUICK_PICKS,
  remove,
  rename,
  saveAs,
  setDefault,
  type PresetData,
  type PresetKind,
  unreadablePresets,
} from "./presets.ts";

const SAMPLE: PresetData = {
  editor: { ...builtinEditorPreset("leetcode").behavior, mistakeMode: "free" },
  appearance: { ...MONKEYTYPE_APPEARANCE, theme: "dracula", fontSize: 24 },
  practice: { setup: { ...DEFAULT_SETUP, sort: "weakest" } },
};

describe.each(PRESET_KINDS)("%s presets", (kind: PresetKind) => {
  const builtin = BUILTINS[kind][0]!;
  const data = SAMPLE[kind] as never;

  it("built-ins exist and are read-only", () => {
    expect(BUILTINS[kind].length).toBeGreaterThan(0);
    expect(() => overwrite(EMPTY_STORE, kind, builtin.id, data)).toThrow(
      PresetError,
    );
    expect(() => rename(EMPTY_STORE, kind, builtin.id, "x")).toThrow(
      /read-only/,
    );
    expect(() => remove(EMPTY_STORE, kind, builtin.id)).toThrow(/read-only/);
  });

  it("save as: unique id and name, validated data", () => {
    const a = saveAs(EMPTY_STORE, kind, "My setup", data);
    expect(a.id).toBe("my-my-setup");
    const b = saveAs(a.store, kind, "My setup", data);
    expect(b.id).toBe("my-my-setup-2");
    expect(findPreset(b.store, kind, b.id)!.name).toBe("My setup (2)");
    expect(() => saveAs(EMPTY_STORE, kind, "  ", data)).toThrow(/name/);
    expect(() =>
      saveAs(EMPTY_STORE, kind, "bad", { nope: true } as never),
    ).toThrow();
  });

  it("overwrite replaces the data", () => {
    const { store, id } = saveAs(
      EMPTY_STORE,
      kind,
      "Mine",
      builtin.data as never,
    );
    const next = overwrite(store, kind, id, data);
    expect(findPreset(next, kind, id)!.data).toEqual(data);
    expect(() => overwrite(store, kind, "missing", data)).toThrow(/no /);
  });

  it("rename (unique names)", () => {
    const one = saveAs(EMPTY_STORE, kind, "One", data);
    const two = saveAs(one.store, kind, "Two", data);
    const renamed = rename(two.store, kind, one.id, "Uno");
    expect(findPreset(renamed, kind, one.id)!.name).toBe("Uno");
    expect(() => rename(two.store, kind, one.id, "two")).toThrow(
      /already exists/,
    );
  });

  it("duplicate (also a built-in)", () => {
    const { store, id } = duplicate(EMPTY_STORE, kind, builtin.id);
    const copy = findPreset(store, kind, id)!;
    expect(copy.name).toBe(`${builtin.name} copy`);
    expect(copy.builtIn).toBe(false);
    expect(copy.data).toEqual(builtin.data);
  });

  it("delete, clearing the default if it pointed there", () => {
    const { store, id } = saveAs(EMPTY_STORE, kind, "Temp", data);
    const withDefault = setDefault(store, kind, id);
    expect(defaultPresetId(withDefault, kind)).toBe(id);
    const gone = remove(withDefault, kind, id);
    expect(findPreset(gone, kind, id)).toBeUndefined();
    expect(defaultPresetId(gone, kind)).toBe(
      defaultPresetId(EMPTY_STORE, kind),
    );
  });

  it("set default (built-in or user)", () => {
    expect(
      defaultPresetId(setDefault(EMPTY_STORE, kind, builtin.id), kind),
    ).toBe(builtin.id);
    expect(() => setDefault(EMPTY_STORE, kind, "nope")).toThrow();
  });

  it("export / import as JSON", () => {
    const { store, id } = saveAs(EMPTY_STORE, kind, "Shared", data);
    const json = exportPreset(kind, findPreset(store, kind, id)!);
    const imported = importPreset(store, kind, json);
    const p = findPreset(imported.store, kind, imported.id)!;
    expect(p.name).toBe("Shared (2)");
    expect(p.data).toEqual(data);
    expect(() => importPreset(EMPTY_STORE, kind, "{")).toThrow(/JSON/);
    expect(() => importPreset(EMPTY_STORE, kind, '{"a":1}')).toThrow(
      /not an exported/,
    );
    const other = PRESET_KINDS.find((k) => k !== kind)!;
    expect(() => importPreset(EMPTY_STORE, other, json)).toThrow(
      new RegExp(`${kind} preset`),
    );
  });

  it("user.json round trip keeps valid presets and drops broken ones", () => {
    const { store } = saveAs(EMPTY_STORE, kind, "Keep", data);
    const user = {
      presets: {
        ...store.presets,
        [kind]: [
          ...store.presets[kind],
          { id: "x", name: "Broken", data: { bad: 1 } },
        ],
      },
      defaults: store.defaults,
    } as never;
    const back = presetStoreFromUser(user);
    expect(allPresets(back, kind).map((p) => p.name)).toContain("Keep");
    expect(allPresets(back, kind).map((p) => p.name)).not.toContain("Broken");
  });
});

describe("quick picks", () => {
  it("are the §5.1 list", () => {
    expect(QUICK_PICKS.map((q) => q.name)).toEqual([
      "Continue last session",
      "Weakest 5",
      "Never practised",
      "Random NeetCode problem",
      "Python idioms sprint",
      "Gotchas review",
      "Today's mix",
    ]);
    const mix = QUICK_PICKS.find((q) => q.id === "todays-mix")!.data.setup;
    expect(mix.sort).toBe("weighted-random");
    expect(mix.session.size).toEqual({ kind: "minutes", n: 20 });
  });
});

describe("saved presets from an older or newer app", () => {
  const leetcode = builtinEditorPreset("leetcode").behavior;

  it("an editor preset missing a field, or with an unknown one, is repaired", () => {
    const { suggestions: _gone, ...missing } = leetcode;
    void _gone;
    const store = presetStoreFromUser({
      presets: {
        editor: [
          { id: "my-a", name: "A", data: missing },
          { id: "my-b", name: "B", data: { ...leetcode, futureToggle: true } },
        ],
        appearance: [],
        practice: [],
      },
      defaults: { editor: null, appearance: null, practice: null },
    });
    expect(store.presets.editor.map((p) => p.id)).toEqual(["my-a", "my-b"]);
    expect(store.presets.editor[0]!.data.suggestions).toBe(
      leetcode.suggestions,
    );
    expect("futureToggle" in store.presets.editor[1]!.data).toBe(false);
  });

  it("what can't be read is reported, so saving keeps it", () => {
    const broken = { id: "my-p", name: "P", data: { setup: 42 } };
    const user = {
      presets: { editor: [], appearance: [], practice: [broken] },
    };
    expect(unreadablePresets(user).practice).toEqual([broken]);
    expect(
      presetStoreFromUser({
        ...user,
        defaults: { editor: null, appearance: null, practice: null },
      }).presets.practice,
    ).toEqual([]);
  });
});
