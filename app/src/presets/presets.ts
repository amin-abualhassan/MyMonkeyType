/**
 * Presets (§5.4): editor behaviour, appearance and practice, managed the same
 * way. Built-ins are read-only; user presets live in user.json. Pure: every
 * operation returns new state (or throws a PresetError with a reason).
 */
import { z } from "zod";
import {
  CLOZE_STRATEGIES,
  DEFAULT_SESSION,
  SORTS,
  type PracticeSetup,
} from "../content/filters.ts";
import { PRACTICE_MODES } from "../data/schema.ts";
import {
  BUILTIN_RECIPES,
  recipeSchema,
  type RecipeData,
} from "../practice/recipes.ts";
import { FADE_STYLES } from "../engine/fade-styles.ts";
import {
  BUILTIN_EDITOR_PRESETS,
  type EditorBehavior,
} from "../editor/behavior.ts";
import {
  DEFAULT_APPEARANCE,
  type SmoothCaret,
} from "../editor/monaco-options.ts";

export type PresetKind = "editor" | "appearance" | "practice";
export const PRESET_KINDS: readonly PresetKind[] = [
  "editor",
  "appearance",
  "practice",
];
/** P2-6: session recipes are the fourth kind (Phase 1's three keep their types). */
export type AnyKind = PresetKind | "recipe";
export const ALL_KINDS: readonly AnyKind[] = [...PRESET_KINDS, "recipe"];

export type Preset<T> = { id: string; name: string; builtIn: boolean; data: T };

// ---- appearance (M5 renders it) ---------------------------------------------

export type AppearanceData = {
  layout: "monkeytype" | "vscode";
  theme: string;
  syntax: "palette" | "vscode" | "off";
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  ligatures: boolean;
  lineNumbers: boolean;
  minimap: boolean;
  caretStyle: "line" | "block" | "outline" | "underline";
  smoothCaret: SmoothCaret;
  focusMode: boolean;
  liveStats: boolean;
  ghostOpacity: number;
  /** hidden code shown as faint bars of its length (§4.5); absent = off */
  showShape?: boolean | undefined;
  /** Monkeytype look: where the typing line stays (0..1 of the editor height); absent = 1/3 */
  scrollAnchor?: number | undefined;
  /** typed characters fade in briefly; absent = off */
  typedFadeIn?: boolean | undefined;
  clickSound: string;
  errorSound: string;
  volume: number;
};

export const MONKEYTYPE_APPEARANCE: AppearanceData = {
  layout: "monkeytype",
  theme: "serika_dark",
  syntax: "palette",
  fontFamily: DEFAULT_APPEARANCE.fontFamily,
  fontSize: DEFAULT_APPEARANCE.fontSize,
  lineHeight: DEFAULT_APPEARANCE.lineHeight,
  ligatures: false,
  lineNumbers: false,
  minimap: false,
  caretStyle: "line",
  smoothCaret: "fast",
  focusMode: true,
  liveStats: true,
  ghostOpacity: 0.55,
  clickSound: "off",
  errorSound: "error1",
  volume: 0.5,
};

export const VSCODE_APPEARANCE: AppearanceData = {
  ...MONKEYTYPE_APPEARANCE,
  layout: "vscode",
  theme: "vscode_dark_plus",
  syntax: "vscode",
  fontFamily: "Cascadia Mono",
  fontSize: 14,
  lineHeight: 19,
  lineNumbers: true,
  focusMode: false,
};

// ---- practice ------------------------------------------------------------------

export type PracticeData = {
  setup: PracticeSetup;
  description?: string;
  /** special built-in: resume the last session instead of a fresh selection */
  continueLast?: boolean;
};

const setup = (
  over: Partial<Omit<PracticeSetup, "session">> & {
    session?: Partial<PracticeSetup["session"]>;
  },
): PracticeSetup => ({
  filters: over.filters ?? {},
  sort: over.sort ?? "curriculum",
  seed: over.seed ?? 1,
  session: { ...DEFAULT_SESSION, ...over.session },
});

/** The quick picks (§5.1) are the built-in practice presets. */
export const QUICK_PICKS: readonly Preset<PracticeData>[] = [
  {
    id: "continue",
    name: "Continue last session",
    builtIn: true,
    data: {
      setup: setup({}),
      continueLast: true,
      description: "pick up where you left off",
    },
  },
  {
    id: "weakest-5",
    name: "Weakest 5",
    builtIn: true,
    data: {
      setup: setup({
        sort: "weakest",
        session: { size: { kind: "count", n: 5 } },
      }),
    },
  },
  {
    id: "never-practised",
    name: "Never practised",
    builtIn: true,
    data: {
      setup: setup({
        filters: { practised: "never" },
        session: { size: { kind: "count", n: 10 } },
      }),
    },
  },
  {
    id: "random-neetcode",
    name: "Random NeetCode problem",
    builtIn: true,
    data: {
      setup: setup({
        filters: {
          kinds: { values: { problem: "include" }, mode: "any" },
          sources: { values: { "neetcode-150": "include" }, mode: "any" },
        },
        sort: "random",
        session: { size: { kind: "count", n: 1 } },
      }),
    },
  },
  {
    id: "python-sprint",
    name: "Python idioms sprint",
    builtIn: true,
    data: {
      setup: setup({
        filters: { kinds: { values: { idiom: "include" }, mode: "any" } },
        sort: "random",
        session: { size: { kind: "count", n: 10 } },
      }),
    },
  },
  {
    id: "gotchas-review",
    name: "Gotchas review",
    builtIn: true,
    data: {
      setup: setup({
        filters: { kinds: { values: { gotcha: "include" }, mode: "any" } },
        sort: "least-recent",
        session: { size: { kind: "all" } },
      }),
    },
  },
  {
    id: "todays-mix",
    name: "Today's mix",
    builtIn: true,
    data: {
      setup: setup({
        sort: "weighted-random",
        session: { size: { kind: "minutes", n: 20 } },
      }),
      description: "weighted random, 20 minutes",
    },
  },
];

/**
 * Phase 2 quick picks that are setups (P2-7); "Daily" and "Worst lines" are
 * actions (ui/practice/quick-actions.ts). Kept apart from Phase 1's list.
 */
export const PHASE2_QUICK_PICKS: readonly Preset<PracticeData>[] = [
  {
    id: "symbol-drill",
    name: "Symbol drill",
    builtIn: true,
    data: {
      setup: setup({ session: { practiceMode: "symbol-drill" } }),
      description: "the symbols you miss most, in short lines",
    },
  },
  {
    id: "cloze-review",
    name: "Cloze review",
    builtIn: true,
    data: {
      setup: setup({
        filters: { srState: { values: { review: "include" }, mode: "any" } },
        sort: "due",
        session: {
          practiceMode: "cloze",
          size: { kind: "count", n: 10 },
        },
      }),
      description: "fill in the blanks of your review cards, due first",
    },
  },
];

export const BUILTIN_APPEARANCE: readonly Preset<AppearanceData>[] = [
  {
    id: "monkeytype",
    name: "Monkeytype",
    builtIn: true,
    data: MONKEYTYPE_APPEARANCE,
  },
  { id: "vscode", name: "VS Code", builtIn: true, data: VSCODE_APPEARANCE },
];

export type PresetData = {
  editor: EditorBehavior;
  appearance: AppearanceData;
  practice: PracticeData;
};
export type AllData = PresetData & { recipe: RecipeData };

export const BUILTINS: { [K in AnyKind]: readonly Preset<AllData[K]>[] } = {
  editor: BUILTIN_EDITOR_PRESETS.map((p) => ({
    id: p.id,
    name: p.name,
    builtIn: true,
    data: p.behavior,
  })),
  appearance: BUILTIN_APPEARANCE,
  practice: [...QUICK_PICKS, ...PHASE2_QUICK_PICKS],
  recipe: BUILTIN_RECIPES,
};

export const DEFAULT_PRESET_IDS: Record<AnyKind, string> = {
  editor: "leetcode",
  appearance: "monkeytype",
  practice: "todays-mix",
  recipe: "daily",
};

// ---- schemas (import / user.json validation) -------------------------------

const editorSchema: z.ZodType<EditorBehavior> = z.strictObject({
  autoIndentOnEnter: z.boolean(),
  indentAfterColon: z.boolean(),
  autoDedentKeywords: z.boolean(),
  autoDedentAfterExit: z.boolean(),
  backspaceIndent: z.boolean(),
  tabInsertsSpaces: z.boolean(),
  tabSize: z.number().int().min(1).max(8),
  autoCloseBrackets: z.boolean(),
  autoCloseQuotes: z.boolean(),
  typeOverClosing: z.boolean(),
  autoSurround: z.boolean(),
  suggestions: z.boolean(),
  wordBasedSuggestions: z.boolean(),
  bracketPairColors: z.boolean(),
  matchBrackets: z.boolean(),
  indentGuides: z.boolean(),
  mistakeMode: z.enum(["strict", "free"]),
  errorSound: z.boolean(),
  errorFlash: z.boolean(),
  hintReveals: z.enum(["token", "line"]),
});

const appearanceSchema: z.ZodType<AppearanceData> = z.strictObject({
  layout: z.enum(["monkeytype", "vscode"]),
  theme: z.string().min(1),
  syntax: z.enum(["palette", "vscode", "off"]),
  fontFamily: z.string().min(1),
  fontSize: z.number().min(8).max(48),
  lineHeight: z.number().min(10).max(80),
  ligatures: z.boolean(),
  lineNumbers: z.boolean(),
  minimap: z.boolean(),
  caretStyle: z.enum(["line", "block", "outline", "underline"]),
  // before §6.5 this was on/off
  smoothCaret: z.preprocess(
    (v) => (v === true ? "fast" : v === false ? "off" : v),
    z.enum(["off", "fast", "medium", "slow"]),
  ),
  focusMode: z.boolean(),
  liveStats: z.boolean(),
  ghostOpacity: z.number().min(0.05).max(1),
  showShape: z.boolean().optional(),
  scrollAnchor: z.number().min(0.1).max(0.7).optional(),
  typedFadeIn: z.boolean().optional(),
  clickSound: z.string(),
  errorSound: z.string(),
  volume: z.number().min(0).max(1),
});

const chip = z.object({
  values: z.record(z.string(), z.enum(["include", "exclude"])),
  mode: z.enum(["any", "all"]),
});
const range = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
});
const yesNo = z.enum(["yes", "no"]);
const practiceSchema: z.ZodType<PracticeData> = z.object({
  description: z.string().optional(),
  continueLast: z.boolean().optional(),
  setup: z.object({
    filters: z
      .object({
        kinds: chip,
        paths: chip,
        topics: chip,
        patterns: chip,
        structures: chip,
        tags: chip,
        difficulty: chip,
        sources: chip,
        trend: chip,
        mastered: chip,
        problemNumber: range,
        typedLines: range,
        chars: range,
        attempts: range,
        bestAccuracy: range,
        lastAccuracy: range,
        avgAccuracy: range,
        bestCpm: range,
        lastCpm: range,
        bestTimeSec: range,
        mistakeRate: range,
        hintRate: range,
        hasPrompt: yesNo,
        hasPrefill: yesNo,
        hasVariants: yesNo,
        starred: yesNo,
        flagged: yesNo,
        changedSinceLast: yesNo,
        hidden: z.enum(["yes", "no", "any"]),
        // Phase 2
        struggling: yesNo,
        srState: chip,
        due: z.union([
          z.object({ kind: z.literal("now") }),
          z.object({ kind: z.literal("today") }),
          z.object({ kind: z.literal("next"), days: z.number().int().min(0) }),
          z.object({
            kind: z.literal("overdue"),
            days: z.number().int().min(0),
          }),
        ]),
        retrievability: range,
        stability: range,
        lapses: range,
        text: z.string(),
        ids: z.array(z.string()),
        practised: z.enum(["never", "practised"]),
        lastPractised: z.object({
          after: z.string().optional(),
          before: z.string().optional(),
          olderThanDays: z.number().optional(),
        }),
      })
      .partial(),
    sort: z.enum(SORTS),
    seed: z.number().int(),
    session: z.object({
      size: z.union([
        z.object({ kind: z.literal("count"), n: z.number().int().min(1) }),
        z.object({ kind: z.literal("minutes"), n: z.number().int().min(1) }),
        z.object({ kind: z.literal("all") }),
      ]),
      repeatEach: z.number().int().min(1),
      repeatUntilAccuracy: z.number().min(0).max(1).nullable(),
      fade: z.union([
        z.literal("auto"),
        z.literal(0),
        z.literal(1),
        z.literal(2),
        z.literal(3),
      ]),
      mistakeMode: z.enum(["current", "strict", "free"]),
      editorPreset: z.string(),
      appearancePreset: z.string(),
      prefill: z.boolean(),
      notes: z.enum(["after", "before", "off"]),
      promptPanel: z.boolean(),
      // Phase 2: optional, so presets saved before it stay valid
      practiceMode: z.enum(PRACTICE_MODES).optional(),
      chunk: z
        .object({
          first: z.number().int().min(0),
          last: z.number().int().min(0),
        })
        .nullable()
        .optional(),
      repeatUntilClean: z.number().int().min(1).nullable().optional(),
      attemptCap: z.number().int().min(1).nullable().optional(),
      fadeStyle: z.enum(FADE_STYLES).optional(),
      cloze: z
        .object({
          strategies: z.array(z.enum(CLOZE_STRATEGIES)),
          density: z.enum(["low", "medium", "high"]),
          showLength: z.boolean(),
        })
        .optional(),
      stream: z
        .union([
          z.object({ kind: z.literal("seconds"), n: z.number().int().min(1) }),
          z.object({ kind: z.literal("items"), n: z.number().int().min(1) }),
        ])
        .optional(),
      drill: z
        .object({
          realShare: z.number().min(0).max(1),
          k: z.number().int().min(1),
        })
        .optional(),
    }),
  }),
}) as z.ZodType<PracticeData>;

export const DATA_SCHEMAS: { [K in AnyKind]: z.ZodType<AllData[K]> } = {
  editor: editorSchema,
  appearance: appearanceSchema,
  practice: practiceSchema,
  recipe: recipeSchema as z.ZodType<RecipeData>,
};

// ---- operations -------------------------------------------------------------------

export class PresetError extends Error {}

export type PresetStore = {
  presets: { [K in PresetKind]: Preset<AllData[K]>[] } & {
    recipe?: Preset<RecipeData>[];
  };
  defaults: Record<PresetKind, string | null> & { recipe?: string | null };
};

/** A kind's saved presets (recipes may be absent in a store from before Phase 2). */
function savedOf<K extends AnyKind>(
  store: PresetStore,
  kind: K,
): Preset<AllData[K]>[] {
  return (store.presets[kind] ?? []) as Preset<AllData[K]>[];
}

export const EMPTY_STORE: PresetStore = {
  presets: { editor: [], appearance: [], practice: [] },
  defaults: { editor: null, appearance: null, practice: null },
};

export function allPresets<K extends AnyKind>(
  store: PresetStore,
  kind: K,
  extra: readonly Preset<AllData[K]>[] = [],
): Preset<AllData[K]>[] {
  return [
    ...(BUILTINS[kind] as Preset<AllData[K]>[]),
    ...extra,
    ...savedOf(store, kind),
  ];
}

export function findPreset<K extends AnyKind>(
  store: PresetStore,
  kind: K,
  id: string,
  extra: readonly Preset<AllData[K]>[] = [],
): Preset<AllData[K]> | undefined {
  return allPresets(store, kind, extra).find((p) => p.id === id);
}

/** The active default (user choice, else the built-in default). */
export function defaultPresetId(store: PresetStore, kind: AnyKind): string {
  return store.defaults[kind] ?? DEFAULT_PRESET_IDS[kind];
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "preset"
  );
}

function uniqueId(store: PresetStore, kind: AnyKind, name: string): string {
  const taken = new Set(allPresets(store, kind).map((p) => p.id));
  const base = `my-${slugify(name)}`;
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

function uniqueName(store: PresetStore, kind: AnyKind, name: string): string {
  const taken = new Set(
    allPresets(store, kind).map((p) => p.name.toLowerCase()),
  );
  if (!taken.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++)
    if (!taken.has(`${name} (${i})`.toLowerCase())) return `${name} (${i})`;
}

function cleanName(name: string): string {
  const n = name.trim();
  if (!n) throw new PresetError("a preset needs a name");
  if (n.length > 60) throw new PresetError("names are at most 60 characters");
  return n;
}

function userPreset<K extends AnyKind>(
  store: PresetStore,
  kind: K,
  id: string,
): Preset<AllData[K]> {
  if (BUILTINS[kind].some((p) => p.id === id))
    throw new PresetError("built-in presets are read-only");
  const p = savedOf(store, kind).find((x) => x.id === id);
  if (!p) throw new PresetError(`no ${kind} preset '${id}'`);
  return p as Preset<AllData[K]>;
}

function withPresets<K extends AnyKind>(
  store: PresetStore,
  kind: K,
  list: Preset<AllData[K]>[],
): PresetStore {
  return { ...store, presets: { ...store.presets, [kind]: list } };
}

export function saveAs<K extends AnyKind>(
  store: PresetStore,
  kind: K,
  name: string,
  data: AllData[K],
): { store: PresetStore; id: string } {
  const n = uniqueName(store, kind, cleanName(name));
  const id = uniqueId(store, kind, n);
  const preset: Preset<AllData[K]> = {
    id,
    name: n,
    builtIn: false,
    data: DATA_SCHEMAS[kind].parse(data),
  };
  return {
    store: withPresets(store, kind, [...savedOf(store, kind), preset]),
    id,
  };
}

export function overwrite<K extends AnyKind>(
  store: PresetStore,
  kind: K,
  id: string,
  data: AllData[K],
): PresetStore {
  userPreset(store, kind, id);
  const parsed = DATA_SCHEMAS[kind].parse(data);
  return withPresets(
    store,
    kind,
    savedOf(store, kind).map((p) => (p.id === id ? { ...p, data: parsed } : p)),
  );
}

export function rename(
  store: PresetStore,
  kind: AnyKind,
  id: string,
  name: string,
): PresetStore {
  userPreset(store, kind, id);
  const n = cleanName(name);
  if (
    allPresets(store, kind).some(
      (p) => p.id !== id && p.name.toLowerCase() === n.toLowerCase(),
    )
  ) {
    throw new PresetError(`a ${kind} preset called '${n}' already exists`);
  }
  return withPresets(
    store,
    kind,
    savedOf(store, kind).map((p) => (p.id === id ? { ...p, name: n } : p)),
  );
}

export function duplicate(
  store: PresetStore,
  kind: AnyKind,
  id: string,
  extra: readonly Preset<AllData[AnyKind]>[] = [],
): { store: PresetStore; id: string } {
  const source = findPreset(store, kind, id, extra);
  if (!source) throw new PresetError(`no ${kind} preset '${id}'`);
  return saveAs(
    store,
    kind,
    `${source.name} copy`,
    structuredClone(source.data) as never,
  );
}

export function remove(
  store: PresetStore,
  kind: AnyKind,
  id: string,
): PresetStore {
  userPreset(store, kind, id);
  const next = withPresets(
    store,
    kind,
    savedOf(store, kind).filter((p) => p.id !== id),
  );
  return next.defaults[kind] === id
    ? { ...next, defaults: { ...next.defaults, [kind]: null } }
    : next;
}

export function setDefault(
  store: PresetStore,
  kind: AnyKind,
  id: string,
  extra: readonly Preset<AllData[AnyKind]>[] = [],
): PresetStore {
  if (!findPreset(store, kind, id, extra))
    throw new PresetError(`no ${kind} preset '${id}'`);
  return { ...store, defaults: { ...store.defaults, [kind]: id } };
}

const exportSchema = z.object({
  mymonkeytype: z.literal("preset"),
  v: z.literal(1),
  kind: z.enum(["editor", "appearance", "practice", "recipe"]),
  name: z.string(),
  data: z.unknown(),
});

export function exportPreset(kind: AnyKind, preset: Preset<unknown>): string {
  return JSON.stringify(
    {
      mymonkeytype: "preset",
      v: 1,
      kind,
      name: preset.name,
      data: preset.data,
    },
    null,
    2,
  );
}

/** Imports an exported preset as a new user preset (renamed if the name is taken). */
export function importPreset(
  store: PresetStore,
  kind: AnyKind,
  json: string,
): { store: PresetStore; id: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new PresetError("not valid JSON");
  }
  const parsed = exportSchema.safeParse(raw);
  if (!parsed.success)
    throw new PresetError("not an exported MyMonkeyType preset");
  if (parsed.data.kind !== kind)
    throw new PresetError(`this is a ${parsed.data.kind} preset, not ${kind}`);
  const data = DATA_SCHEMAS[kind].safeParse(parsed.data.data);
  if (!data.success)
    throw new PresetError(
      `invalid ${kind} preset: ${data.error.issues[0]?.message ?? "bad data"}`,
    );
  return saveAs(store, kind, parsed.data.name, data.data as never);
}

/** Reads the preset part of user.json, dropping anything invalid. */
/**
 * A saved preset's data, repaired if the app changed since it was saved:
 * editor and appearance presets that still have most of their fields get
 * the missing ones from the built-in defaults and lose ones the app no
 * longer knows. Practice presets must
 * parse as they are.
 */
function readPresetData(kind: AnyKind, data: unknown) {
  const parsed = DATA_SCHEMAS[kind].safeParse(data);
  if (parsed.success || kind === "practice" || kind === "recipe") return parsed;
  if (!data || typeof data !== "object") return parsed;
  const base: Record<string, unknown> =
    kind === "editor"
      ? (BUILTINS.editor[0]!.data as unknown as Record<string, unknown>)
      : (MONKEYTYPE_APPEARANCE as unknown as Record<string, unknown>);
  const known = Object.fromEntries(
    Object.entries(data).filter(([k]) => k in base),
  );
  // only a preset that is mostly there (an app version apart), not junk
  if (Object.keys(known).length * 2 < Object.keys(base).length) return parsed;
  return DATA_SCHEMAS[kind].safeParse({ ...base, ...known });
}

/** Saved presets that can't be read even after repair: kept as they are on save. */
export function unreadablePresets(user: {
  presets: Partial<Record<AnyKind, unknown[]>>;
}): Record<AnyKind, unknown[]> {
  const out = {
    editor: [],
    appearance: [],
    practice: [],
    recipe: [],
  } as Record<AnyKind, unknown[]>;
  for (const kind of ALL_KINDS) {
    for (const raw of user.presets[kind] ?? []) {
      const p = raw as Partial<Preset<unknown>>;
      const ok =
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        readPresetData(kind, p.data).success;
      if (!ok) out[kind].push(raw);
    }
  }
  return out;
}

export function presetStoreFromUser(user: {
  presets: Partial<Record<AnyKind, unknown[]>>;
  defaults: Partial<Record<AnyKind, string | null>>;
}): PresetStore {
  const presets = {
    editor: [],
    appearance: [],
    practice: [],
    recipe: [],
  } as PresetStore["presets"];
  for (const kind of ALL_KINDS) {
    for (const raw of user.presets[kind] ?? []) {
      const p = raw as Partial<Preset<unknown>>;
      const data = readPresetData(kind, p.data);
      if (
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        data.success
      ) {
        (presets[kind] as Preset<unknown>[]).push({
          id: p.id,
          name: p.name,
          builtIn: false,
          data: data.data,
        });
      }
    }
  }
  return { presets, defaults: { ...EMPTY_STORE.defaults, ...user.defaults } };
}
