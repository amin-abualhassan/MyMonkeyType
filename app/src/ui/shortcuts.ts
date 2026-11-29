/**
 * App shortcuts (§6.3): defaults, canonical key combos, and the conflict
 * check used when rebinding. Tab and Enter are never app shortcuts, and no
 * shortcut may take a key the editor needs for typing or editing code.
 */

export const ACTIONS = {
  palette: { label: "Command palette", key: "Ctrl+Shift+P" },
  pause: { label: "Pause / menu", key: "Escape" },
  restart: { label: "Restart snippet", key: "Alt+R" },
  next: { label: "Next snippet", key: "Alt+N" },
  hint: { label: "Hint", key: "Ctrl+;" },
  submit: { label: "Submit (free mode)", key: "Ctrl+Enter" },
  setup: { label: "Open practice setup", key: "Alt+P" },
  star: { label: "Star current", key: "Alt+S" },
  flag: { label: "Flag current", key: "Alt+F" },
} as const;

export type ActionId = keyof typeof ACTIONS;
export const ACTION_IDS = Object.keys(ACTIONS) as ActionId[];
export type Bindings = Record<ActionId, string>;

export function defaultBindings(): Bindings {
  return Object.fromEntries(
    ACTION_IDS.map((a) => [a, ACTIONS[a].key]),
  ) as Bindings;
}

export function bindingsFrom(
  overrides: Partial<Record<string, string>> | undefined,
): Bindings {
  const b = defaultBindings();
  for (const a of ACTION_IDS) {
    const v = overrides?.[a];
    if (typeof v === "string" && v) b[a] = normalizeCombo(v);
  }
  return b;
}

/**
 * Phase 2.5 additions (D2.5 "reveal answer"), kept apart from the §6.3
 * table above so Phase 1's defaults stay exactly as specified.
 */
export const RECALL_ACTIONS = {
  reveal: { label: "Reveal answer", key: "Ctrl+'" },
} as const;
export type RecallActionId = keyof typeof RECALL_ACTIONS;
export type AnyActionId = ActionId | RecallActionId;
export type AllBindings = Record<AnyActionId, string>;
export const ALL_ACTION_IDS: AnyActionId[] = [
  ...ACTION_IDS,
  ...(Object.keys(RECALL_ACTIONS) as RecallActionId[]),
];

export function actionLabel(a: AnyActionId): string {
  return a in RECALL_ACTIONS
    ? RECALL_ACTIONS[a as RecallActionId].label
    : ACTIONS[a as ActionId].label;
}

export function allDefaultBindings(): AllBindings {
  return { ...defaultBindings(), reveal: RECALL_ACTIONS.reveal.key };
}

/** Every app shortcut, §6.3's and Phase 2.5's, with the user's overrides. */
export function allBindingsFrom(
  overrides: Partial<Record<string, string>> | undefined,
): AllBindings {
  const b: AllBindings = {
    ...bindingsFrom(overrides),
    reveal: RECALL_ACTIONS.reveal.key,
  };
  const v = overrides?.["reveal"];
  if (typeof v === "string" && v) b.reveal = normalizeCombo(v);
  return b;
}

const MOD_ORDER = ["Ctrl", "Alt", "Shift", "Meta"] as const;
const KEY_ALIASES: Record<string, string> = {
  esc: "Escape",
  escape: "Escape",
  enter: "Enter",
  return: "Enter",
  tab: "Tab",
  space: "Space",
  " ": "Space",
  del: "Delete",
  delete: "Delete",
  backspace: "Backspace",
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
  arrowleft: "ArrowLeft",
  arrowright: "ArrowRight",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown",
};

function normalizeKey(k: string): string {
  const lower = k.toLowerCase();
  if (KEY_ALIASES[lower]) return KEY_ALIASES[lower]!;
  if (/^f\d{1,2}$/.test(lower)) return lower.toUpperCase();
  if (k.length === 1) return k.toUpperCase();
  return k.charAt(0).toUpperCase() + k.slice(1);
}

/** "shift+ctrl+p" -> "Ctrl+Shift+P"; throws on an empty or modifier-only combo. */
export function normalizeCombo(combo: string): string {
  const parts = combo.split("+").map((p) => p.trim());
  // "Ctrl++" means Ctrl and the plus key
  if (combo.endsWith("++")) parts.splice(parts.length - 2, 2, "+");
  const mods = new Set<string>();
  let key = "";
  for (const p of parts) {
    const low = p.toLowerCase();
    if (low === "ctrl" || low === "control" || low === "cmd") mods.add("Ctrl");
    else if (low === "alt" || low === "option") mods.add("Alt");
    else if (low === "shift") mods.add("Shift");
    else if (low === "meta" || low === "win" || low === "super")
      mods.add("Meta");
    else if (p !== "") key = normalizeKey(p);
  }
  if (!key) throw new Error(`no key in '${combo}'`);
  return [...MOD_ORDER.filter((m) => mods.has(m)), key].join("+");
}

/** The combo a keyboard event represents (uses `code` for letters so Alt+R works on every layout). */
export function comboFromEvent(
  e: Pick<
    KeyboardEvent,
    "key" | "code" | "ctrlKey" | "altKey" | "shiftKey" | "metaKey"
  >,
): string | null {
  if (
    ["Control", "Alt", "Shift", "Meta", "AltGraph", "CapsLock"].includes(e.key)
  )
    return null;
  let key = e.key;
  const letter = /^Key([A-Z])$/.exec(e.code);
  const digit = /^Digit(\d)$/.exec(e.code);
  if (letter) key = letter[1]!;
  else if (digit) key = digit[1]!;
  else if (e.code === "Semicolon") key = ";";
  else if (e.code === "Quote") key = "'";
  const mods = [
    e.ctrlKey && "Ctrl",
    e.altKey && "Alt",
    e.shiftKey && "Shift",
    e.metaKey && "Meta",
  ].filter(Boolean);
  return [...mods, normalizeKey(key)].join("+");
}

/**
 * Keys the editor needs (typing, editing, moving, undo, clipboard): Monaco's
 * own bindings for them must keep working, so no app shortcut may use them.
 */
const RESERVED = new Set(
  [
    "Tab",
    "Shift+Tab",
    "Enter",
    "Shift+Enter",
    "Backspace",
    "Delete",
    "Ctrl+Backspace",
    "Ctrl+Delete",
    "Space",
    "Home",
    "End",
    "Ctrl+Home",
    "Ctrl+End",
    "PageUp",
    "PageDown",
    "Ctrl+Z",
    "Ctrl+Y",
    "Ctrl+Shift+Z",
    "Ctrl+A",
    "Ctrl+C",
    "Ctrl+X",
    "Ctrl+V",
    "Ctrl+Insert",
    "Shift+Insert",
    ...["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].flatMap((k) => [
      k,
      `Shift+${k}`,
      `Ctrl+${k}`,
      `Ctrl+Shift+${k}`,
    ]),
    "Shift+Home",
    "Shift+End",
    "Ctrl+Shift+Home",
    "Ctrl+Shift+End",
  ].map((c) => normalizeCombo(c)),
);

export type BindingCheck =
  { ok: true; combo: string } | { ok: false; reason: string };

export function checkBinding(
  bindings: Bindings | AllBindings,
  action: AnyActionId,
  combo: string,
): BindingCheck {
  let c: string;
  try {
    c = normalizeCombo(combo);
  } catch (e) {
    return { ok: false, reason: (e as Error).message };
  }
  if (RESERVED.has(c))
    return { ok: false, reason: `${c} is needed by the editor` };
  const parts = c.split("+");
  const key = parts[parts.length - 1]!;
  const hasCtrlOrAlt =
    parts.includes("Ctrl") || parts.includes("Alt") || parts.includes("Meta");
  if (!hasCtrlOrAlt && key !== "Escape" && !/^F\d+$/.test(key)) {
    return {
      ok: false,
      reason: `${c} would type a character: add Ctrl or Alt`,
    };
  }
  const all = bindings as Partial<AllBindings>;
  const other = ALL_ACTION_IDS.find((a) => a !== action && all[a] === c);
  if (other)
    return { ok: false, reason: `${c} is already "${actionLabel(other)}"` };
  return { ok: true, combo: c };
}
