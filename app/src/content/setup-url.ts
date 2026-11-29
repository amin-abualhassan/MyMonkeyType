/**
 * Practice setup <-> URL query (two-way, readable, bookmarkable):
 *   ?kind=algorithm,-problem&topic=graph,heap&topic.all=1&lines=2-10
 *   &q=heapq&sort=weakest&size=20m&repeat=2&until=95&fade=auto
 * A "-" prefix excludes a chip value; ranges are "min-max", "min-" or "-max".
 * Defaults are left out, so an empty query means the default setup.
 */
import { PRACTICE_MODES, type PracticeMode } from "../data/schema.ts";
import { QUESTION_KEYS, decodeQuestions, encodeQuestions } from "./question-url.ts";
import { FADE_STYLES, type FadeStyle } from "../engine/fade-styles.ts";
import {
  CLOZE_STRATEGIES,
  DEFAULT_CLOZE,
  DEFAULT_DRILL,
  type ClozeStrategy,
  DEFAULT_SESSION,
  SORTS,
  type ChipFilter,
  type PracticeFilters,
  type PracticeSetup,
  type Range,
  type SessionSettings,
  type SortKey,
  type YesNo,
} from "./filters.ts";

const CHIP_KEYS = {
  kinds: "kind",
  paths: "path",
  topics: "topic",
  patterns: "pattern",
  structures: "struct",
  tags: "tag",
  difficulty: "diff",
  sources: "src",
  trend: "trend",
  mastered: "mastered",
  srState: "srstate",
  // Phase 2.5
  drillTypes: "dtype",
  drillSets: "dset",
} as const satisfies Partial<Record<keyof PracticeFilters, string>>;

const RANGE_KEYS = {
  problemNumber: "num",
  typedLines: "lines",
  chars: "chars",
  attempts: "attempts",
  bestAccuracy: "bestacc",
  lastAccuracy: "lastacc",
  avgAccuracy: "avgacc",
  bestCpm: "bestcpm",
  lastCpm: "lastcpm",
  bestTimeSec: "besttime",
  mistakeRate: "mistakes",
  hintRate: "hints",
  retrievability: "retr",
  stability: "stab",
  lapses: "lapses",
} as const satisfies Partial<Record<keyof PracticeFilters, string>>;

const YESNO_KEYS = {
  hasPrompt: "hasprompt",
  hasPrefill: "hasprefill",
  hasVariants: "variants",
  starred: "starred",
  flagged: "flagged",
  changedSinceLast: "changed",
  struggling: "struggling",
  // Phase 2.5
  solid: "solid",
} as const satisfies Partial<Record<keyof PracticeFilters, string>>;

/** Every query key the setup uses (others, like `snippet`, are left alone). */
export const SETUP_KEYS: readonly string[] = [
  ...Object.values(CHIP_KEYS).flatMap((k) => [k, `${k}.all`]),
  ...Object.values(RANGE_KEYS),
  ...Object.values(YESNO_KEYS),
  "hidden",
  "q",
  "ids",
  "practised",
  "after",
  "before",
  "older",
  "sort",
  "seed",
  "size",
  "repeat",
  "until",
  "fade",
  "mode",
  "preset",
  "look",
  "prefill",
  "notes",
  "promptpanel",
  // Phase 2
  "due",
  "pmode",
  "chunk",
  "clean",
  "fstyle",
  "cloze",
  "density",
  "showlen",
  "stream",
  "drillmix",
  "drillk",
  "cap",
  // question track
  ...QUESTION_KEYS,
];

const num = (s: string) => (s === "" ? undefined : Number(s));
const isNum = (n: number | undefined): n is number => n !== undefined && Number.isFinite(n);

function encodeRange(r: Range | undefined): string | null {
  if (!r || (r.min === undefined && r.max === undefined)) return null;
  return `${r.min ?? ""}-${r.max ?? ""}`;
}

function decodeRange(s: string | null): Range | undefined {
  if (!s) return undefined;
  // ranges are never negative: "-5" means "up to 5", a bare "5" means exactly 5
  const m = /^([\d.]*)-([\d.]*)$/.exec(s.replace(/^([\d.]+)$/, "$1-$1"));
  if (!m) return undefined;
  const min = num(m[1]!);
  const max = num(m[2]!);
  const r: Range = {};
  if (isNum(min)) r.min = min;
  if (isNum(max)) r.max = max;
  return r.min === undefined && r.max === undefined ? undefined : r;
}

function encodeChips(f: ChipFilter | undefined): string | null {
  if (!f) return null;
  const parts = Object.entries(f.values).map(([v, s]) => (s === "exclude" ? `-${v}` : v));
  return parts.length ? parts.join(",") : null;
}

function decodeChips(s: string | null, all: boolean): ChipFilter | undefined {
  if (!s) return undefined;
  const values: ChipFilter["values"] = {};
  for (const raw of s.split(",")) {
    const v = raw.trim();
    if (!v) continue;
    if (v.startsWith("-")) values[v.slice(1)] = "exclude";
    else values[v] = "include";
  }
  return Object.keys(values).length ? { values, mode: all ? "all" : "any" } : undefined;
}

export function encodeSetup(setup: PracticeSetup): URLSearchParams {
  const q = new URLSearchParams();
  const f = setup.filters;
  for (const [field, key] of Object.entries(CHIP_KEYS) as [keyof typeof CHIP_KEYS, string][]) {
    const chips = f[field];
    const v = encodeChips(chips);
    if (v) {
      q.set(key, v);
      if (chips?.mode === "all") q.set(`${key}.all`, "1");
    }
  }
  for (const [field, key] of Object.entries(RANGE_KEYS) as [keyof typeof RANGE_KEYS, string][]) {
    const v = encodeRange(f[field]);
    if (v) q.set(key, v);
  }
  for (const [field, key] of Object.entries(YESNO_KEYS) as [keyof typeof YESNO_KEYS, string][]) {
    const v = f[field];
    if (v) q.set(key, v);
  }
  if (f.hidden) q.set("hidden", f.hidden);
  if (f.text?.trim()) q.set("q", f.text);
  if (f.ids?.length) q.set("ids", f.ids.join(","));
  if (f.practised) q.set("practised", f.practised);
  if (f.lastPractised?.after) q.set("after", f.lastPractised.after);
  if (f.lastPractised?.before) q.set("before", f.lastPractised.before);
  if (f.lastPractised?.olderThanDays !== undefined) q.set("older", String(f.lastPractised.olderThanDays));
  if (f.due) q.set("due", f.due.kind === "next" || f.due.kind === "overdue" ? f.due.kind + String(f.due.days) : f.due.kind);

  if (setup.sort !== "curriculum") q.set("sort", setup.sort);
  if (setup.sort === "random" || setup.sort === "weighted-random") q.set("seed", String(setup.seed));
  const s = setup.session;
  const d = DEFAULT_SESSION;
  const size = s.size.kind === "all" ? "all" : s.size.kind === "minutes" ? `${s.size.n}m` : String(s.size.n);
  if (JSON.stringify(s.size) !== JSON.stringify(d.size)) q.set("size", size);
  if (s.repeatEach !== d.repeatEach) q.set("repeat", String(s.repeatEach));
  if (s.repeatUntilAccuracy !== null) q.set("until", String(Math.round(s.repeatUntilAccuracy * 100)));
  if (s.fade !== d.fade) q.set("fade", String(s.fade));
  if (s.mistakeMode !== "current") q.set("mode", s.mistakeMode);
  if (s.editorPreset !== "current") q.set("preset", s.editorPreset);
  if (s.appearancePreset !== "current") q.set("look", s.appearancePreset);
  if (!s.prefill) q.set("prefill", "0");
  if (s.notes !== d.notes) q.set("notes", s.notes);
  if (!s.promptPanel) q.set("promptpanel", "0");
  encodePhase2(s, q);
  return q;
}

/** Phase 2 session keys (left out when absent or default). */
function encodePhase2(s: SessionSettings, q: URLSearchParams): void {
  encodeQuestions(s.questions, q);
  if (s.practiceMode && s.practiceMode !== "normal") q.set("pmode", s.practiceMode);
  if (s.chunk) q.set("chunk", String(s.chunk.first + 1) + "-" + String(s.chunk.last + 1));
  if (s.repeatUntilClean) q.set("clean", String(s.repeatUntilClean));
  if (s.fadeStyle && s.fadeStyle !== "lines") q.set("fstyle", s.fadeStyle);
  if (s.cloze) {
    const all = s.cloze.strategies.length === CLOZE_STRATEGIES.length;
    if (!all) q.set("cloze", s.cloze.strategies.join(",") || "none");
    if (s.cloze.density !== DEFAULT_CLOZE.density) q.set("density", s.cloze.density);
    if (!s.cloze.showLength) q.set("showlen", "0");
  }
  if (s.stream) q.set("stream", s.stream.kind === "seconds" ? String(s.stream.n) + "s" : String(s.stream.n));
  if (s.attemptCap)
    q.set(
      "cap",
      s.attemptCap % 60 === 0 ? `${s.attemptCap / 60}m` : `${s.attemptCap}s`,
    );
  if (s.drill) {
    if (s.drill.realShare !== DEFAULT_DRILL.realShare) q.set("drillmix", String(Math.round(s.drill.realShare * 100)));
    if (s.drill.k !== DEFAULT_DRILL.k) q.set("drillk", String(s.drill.k));
  }
}

const yesNoOf = (v: string | null): YesNo | undefined => (v === "yes" || v === "no" ? v : undefined);

export function decodeSetup(q: URLSearchParams): PracticeSetup {
  const filters: PracticeFilters = {};
  for (const [field, key] of Object.entries(CHIP_KEYS) as [keyof typeof CHIP_KEYS, string][]) {
    const chips = decodeChips(q.get(key), q.get(`${key}.all`) === "1");
    if (chips) filters[field] = chips;
  }
  for (const [field, key] of Object.entries(RANGE_KEYS) as [keyof typeof RANGE_KEYS, string][]) {
    const r = decodeRange(q.get(key));
    if (r) filters[field] = r;
  }
  for (const [field, key] of Object.entries(YESNO_KEYS) as [keyof typeof YESNO_KEYS, string][]) {
    const v = yesNoOf(q.get(key));
    if (v) filters[field] = v;
  }
  const hidden = q.get("hidden");
  if (hidden === "yes" || hidden === "no" || hidden === "any") filters.hidden = hidden;
  const text = q.get("q");
  if (text?.trim()) filters.text = text;
  const ids = q.get("ids");
  if (ids) filters.ids = ids.split(",").filter(Boolean);
  const practised = q.get("practised");
  if (practised === "never" || practised === "practised") filters.practised = practised;
  const after = q.get("after");
  const before = q.get("before");
  const older = num(q.get("older") ?? "");
  if (after || before || isNum(older)) {
    filters.lastPractised = {
      ...(after ? { after } : {}),
      ...(before ? { before } : {}),
      ...(isNum(older) ? { olderThanDays: older } : {}),
    };
  }

  const due = q.get("due") ?? "";
  const dueN = DUE_RE.exec(due);
  if (due === "now" || due === "today") filters.due = { kind: due };
  else if (dueN) filters.due = { kind: dueN[1] as "next" | "overdue", days: Number(dueN[2]) };

  const sortRaw = q.get("sort");
  const sort: SortKey = (SORTS as readonly string[]).includes(sortRaw ?? "") ? (sortRaw as SortKey) : "curriculum";
  const seed = Number.parseInt(q.get("seed") ?? "", 10);

  const session: SessionSettings = { ...DEFAULT_SESSION };
  const size = q.get("size");
  if (size === "all") session.size = { kind: "all" };
  else if (size && /^\d+m$/.test(size)) session.size = { kind: "minutes", n: Number.parseInt(size, 10) };
  else if (size && /^\d+$/.test(size)) session.size = { kind: "count", n: Number.parseInt(size, 10) };
  const repeat = Number.parseInt(q.get("repeat") ?? "", 10);
  if (repeat >= 1) session.repeatEach = repeat;
  const until = Number.parseInt(q.get("until") ?? "", 10);
  if (until >= 1 && until <= 100) session.repeatUntilAccuracy = until / 100;
  const fade = q.get("fade");
  if (fade === "0" || fade === "1" || fade === "2" || fade === "3") session.fade = Number(fade) as 0 | 1 | 2 | 3;
  const mode = q.get("mode");
  if (mode === "strict" || mode === "free") session.mistakeMode = mode;
  session.editorPreset = q.get("preset") ?? "current";
  session.appearancePreset = q.get("look") ?? "current";
  session.prefill = q.get("prefill") !== "0";
  const notes = q.get("notes");
  if (notes === "before" || notes === "after" || notes === "off") session.notes = notes;
  session.promptPanel = q.get("promptpanel") !== "0";
  decodePhase2(q, session);

  return { filters, sort, session, seed: Number.isFinite(seed) ? seed : 1 };
}

const RANGE_RE = /^(\d+)-(\d+)$/;
const DUE_RE = /^(next|overdue)(\d+)$/;
const SECONDS_RE = /^(\d+)s$/;
const DIGITS_RE = /^\d+$/;

/** Phase 2 session keys; absent keys leave the Phase 1 defaults untouched. */
function decodePhase2(q: URLSearchParams, session: SessionSettings): void {
  const questions = decodeQuestions(q);
  if (questions) session.questions = questions;
  const pmode = q.get("pmode");
  if ((PRACTICE_MODES as readonly string[]).includes(pmode ?? "") && pmode !== "normal")
    session.practiceMode = pmode as PracticeMode;
  const chunk = RANGE_RE.exec(q.get("chunk") ?? "");
  if (chunk) {
    const a = Number(chunk[1]) - 1;
    const b = Number(chunk[2]) - 1;
    if (a >= 0 && b >= a) session.chunk = { first: a, last: b };
  }
  const clean = Number.parseInt(q.get("clean") ?? "", 10);
  if (clean >= 1) session.repeatUntilClean = clean;
  const fstyle = q.get("fstyle");
  if ((FADE_STYLES as readonly string[]).includes(fstyle ?? "") && fstyle !== "lines")
    session.fadeStyle = fstyle as FadeStyle;
  const cloze = q.get("cloze");
  const density = q.get("density");
  const showlen = q.get("showlen");
  if (cloze !== null || density !== null || showlen !== null) {
    const strategies =
      cloze === null
        ? [...CLOZE_STRATEGIES]
        : cloze
            .split(",")
            .filter((x): x is ClozeStrategy => (CLOZE_STRATEGIES as readonly string[]).includes(x));
    session.cloze = {
      strategies,
      density: density === "low" || density === "high" || density === "medium" ? density : DEFAULT_CLOZE.density,
      showLength: showlen !== "0",
    };
  }
  const stream = q.get("stream") ?? "";
  const secs = SECONDS_RE.exec(stream);
  if (secs) session.stream = { kind: "seconds", n: Number(secs[1]) };
  else if (DIGITS_RE.test(stream)) session.stream = { kind: "items", n: Number(stream) };
  const cap = /^(\d+)(m|s)$/.exec(q.get("cap") ?? "");
  if (cap && Number(cap[1]) > 0)
    session.attemptCap = Number(cap[1]) * (cap[2] === "m" ? 60 : 1);
  const mix = Number.parseInt(q.get("drillmix") ?? "", 10);
  const k = Number.parseInt(q.get("drillk") ?? "", 10);
  if ((mix >= 0 && mix <= 100) || k >= 1) {
    session.drill = {
      realShare: mix >= 0 && mix <= 100 ? mix / 100 : DEFAULT_DRILL.realShare,
      k: k >= 1 ? k : DEFAULT_DRILL.k,
    };
  }
}

/** Replaces the setup keys of `current` with `setup`'s, keeping other keys. */
export function withSetup(current: URLSearchParams, setup: PracticeSetup): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const key of SETUP_KEYS) next.delete(key);
  for (const [k, v] of encodeSetup(setup)) next.set(k, v);
  return next;
}
