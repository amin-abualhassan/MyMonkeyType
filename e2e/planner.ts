/**
 * Keystroke planner: the keys a person would press to type a target in the
 * editor with a given preset. It models what the editor does on its own
 * (auto-indent, auto-close, overtype, Enter between brackets) and types
 * only the rest, the way you would in VS Code.
 *
 * Written independently of app/src/engine (it imports nothing from the app),
 * so the typing tests don't grade themselves.
 */

export type PlannerPreset = {
  autoIndent: boolean;
  indentAfterColon: boolean;
  outdentAfterExit: boolean;
  autoCloseBrackets: boolean;
  autoCloseQuotes: boolean;
  overtype: boolean;
  /** Backspace in leading whitespace removes a whole indent level */
  backspaceIndent: boolean;
};

export const PLANNER_PRESETS: Record<
  "leetcode" | "vscode" | "plain",
  PlannerPreset
> = {
  leetcode: {
    autoIndent: true,
    indentAfterColon: true,
    outdentAfterExit: true,
    autoCloseBrackets: true,
    autoCloseQuotes: true,
    overtype: true,
    backspaceIndent: true,
  },
  vscode: {
    autoIndent: true,
    indentAfterColon: true,
    outdentAfterExit: true,
    autoCloseBrackets: true,
    autoCloseQuotes: true,
    overtype: true,
    backspaceIndent: true,
  },
  plain: {
    autoIndent: false,
    indentAfterColon: false,
    outdentAfterExit: false,
    autoCloseBrackets: false,
    autoCloseQuotes: false,
    overtype: false,
    backspaceIndent: false,
  },
};

export type Action =
  { kind: "type"; text: string } | { kind: "key"; key: string };

export type LinePlan = {
  /** target line this group finishes */
  line: number;
  actions: Action[];
  /** target offset reached once the line's text is typed */
  endOffset: number;
};

const TAB = 4;
const OPEN_TO_CLOSE: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = ")]}";
/** characters after the cursor that let an opener auto-close (Monaco's autoCloseBefore) */
const AUTO_CLOSE_BEFORE = ";:.,=}])> \t";
const STRING_PREFIX = /[rRuUfFbB]$/;
const WORD_CHAR = /[A-Za-z0-9_]/;

const indentOf = (s: string) => s.length - s.trimStart().length;

/** Does Enter after this line indent the next one? (block header ending in ':') */
function opensBlock(line: string): boolean {
  const code = line.replace(/\s+#.*$/, "").trimEnd();
  return (
    code.endsWith(":") &&
    /^\s*(?:(?:async\s+)?(?:def|for|with)|class|if|elif|else|while|try|except|finally|match|case)\b/.test(
      code,
    )
  );
}

/** Does Enter after this line outdent the next one? */
function closesBlock(line: string): boolean {
  const code = line.trim();
  if (/^(?:pass|break|continue|raise)$/.test(code))
    return indentOf(line) > 0 || code === "pass";
  return (
    /^(?:return|raise)\b/.test(code) &&
    indentOf(line) > 0 &&
    !/[([{]$/.test(code)
  );
}

type State = {
  /** indentation already on the cursor line (cursor sits right after it) */
  cur: number;
  /** auto-inserted closers after the cursor on this line, innermost first */
  pending: string[];
  /** closer lines created below the cursor by Enter between brackets, nearest first */
  below: { indent: number; text: string }[];
  /** locked text right after the cursor (a gap ending mid-line, P2-1.1); "" = line end */
  after: string;
};

function typeContent(
  text: string,
  preset: PlannerPreset,
  st: State,
  out: Action[],
) {
  let quote: string | null = null; // inside a string literal opened with this quote
  let typedOnLine = "";
  for (const ch of text) {
    const top = st.pending[0];
    if (
      preset.overtype &&
      top === ch &&
      (CLOSERS.includes(ch) || ch === quote)
    ) {
      // typing over an auto-inserted closer
      out.push({ kind: "type", text: ch });
      st.pending.shift();
      if (ch === quote) quote = null;
      typedOnLine += ch;
      continue;
    }
    out.push({ kind: "type", text: ch });
    // the editor auto-closes only before whitespace, a closer or punctuation:
    // an auto-inserted closer, else the locked text after a gap, else line end
    const next = top ?? st.after;
    const nextIsFree = next === "" || AUTO_CLOSE_BEFORE.includes(next);
    if (quote !== null) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      const before = typedOnLine.at(-1) ?? "";
      const prefixed =
        STRING_PREFIX.test(before) && !WORD_CHAR.test(typedOnLine.at(-2) ?? "");
      const afterWord = before !== "" && WORD_CHAR.test(before);
      if (preset.autoCloseQuotes && nextIsFree && (prefixed || !afterWord))
        st.pending.unshift(ch);
      quote = ch;
    } else if (ch in OPEN_TO_CLOSE && preset.autoCloseBrackets && nextIsFree) {
      st.pending.unshift(OPEN_TO_CLOSE[ch]!);
    }
    typedOnLine += ch;
  }
}

function setIndent(
  from: number,
  to: number,
  preset: PlannerPreset,
  out: Action[],
) {
  if (from > to) {
    const presses = preset.backspaceIndent
      ? Math.ceil((from - to) / TAB)
      : from - to;
    for (let i = 0; i < presses; i++)
      out.push({ kind: "key", key: "Backspace" });
    // a tab-stop Backspace can overshoot when `to` isn't on a tab stop
    const reached = preset.backspaceIndent
      ? Math.max(0, from - presses * TAB)
      : to;
    if (reached < to)
      out.push({ kind: "type", text: " ".repeat(to - reached) });
  } else if (from < to) {
    const tabs = Math.floor((to - from) / TAB);
    for (let i = 0; i < tabs; i++) out.push({ kind: "key", key: "Tab" });
    if ((to - from) % TAB)
      out.push({ kind: "type", text: " ".repeat((to - from) % TAB) });
  }
}

/** Indentation the editor gives the new line when Enter is pressed after `line`. */
function indentAfterEnter(line: string, preset: PlannerPreset): number {
  if (!preset.autoIndent) return 0;
  const ind = indentOf(line);
  if (line.trim() === "") return line.length;
  if (preset.indentAfterColon && opensBlock(line)) return ind + TAB;
  if (preset.outdentAfterExit && closesBlock(line))
    return Math.max(0, ind - TAB);
  if (/[([{]\s*$/.test(line)) return ind + TAB;
  return ind;
}

/**
 * Plan the keys for `target` (the typed region). With a prefill shown, the
 * editor starts on the line after it, already indented like the first
 * target line; otherwise the editor starts empty.
 */
export function planKeys(
  target: string,
  preset: PlannerPreset,
  startIndent: number,
  after = "",
): LinePlan[] {
  const lines = target.split("\n");
  const st: State = {
    cur: startIndent,
    pending: [],
    below: [],
    after: after[0] ?? "",
  };
  const plans: LinePlan[] = [];
  let offset = 0;

  lines.forEach((line, i) => {
    const actions: Action[] = [];
    const ti = indentOf(line);
    const content = line.slice(ti);
    const below = st.below[0];

    if (i > 0) {
      const prev = lines[i - 1]!;
      // the next line is a closer line the editor already made: go there
      if (
        below &&
        content !== "" &&
        below.indent === ti &&
        content.startsWith(below.text) &&
        st.pending.length === 0
      ) {
        actions.push(
          { kind: "key", key: "ArrowDown" },
          { kind: "key", key: "End" },
        );
        st.below.shift();
        st.cur = ti;
        typeContent(content.slice(below.text.length), preset, st, actions);
        offset += line.length;
        plans.push({ line: i, actions, endOffset: offset });
        offset += 1;
        return;
      }
      actions.push({ kind: "key", key: "Enter" });
      if (st.pending.length > 0) {
        // Enter between brackets: closers move to their own line below
        const lineIndent = indentOf(prev);
        st.below.unshift({ indent: lineIndent, text: st.pending.join("") });
        st.pending = [];
        st.cur = lineIndent + TAB;
      } else {
        st.cur = prev.trim() === "" ? st.cur : indentAfterEnter(prev, preset);
      }
    }

    if (content !== "") {
      setIndent(st.cur, ti, preset, actions);
      st.cur = ti;
      typeContent(content, preset, st, actions);
    }
    offset += line.length;
    plans.push({ line: i, actions, endOffset: offset });
    offset += 1;
  });
  return plans;
}

/** One editable gap of a locked-range layout (P2-1.1). */
export type GapSpec = {
  /** the gap's target text */
  target: string;
  /** indentation already in the gap (a gap starting a line has it pre-typed) */
  startIndent: number;
  /** the locked text that follows the gap on its line ("" = the line ends) */
  after: string;
};

/**
 * Keys for each gap, in order. The editor moves the caret to the next gap
 * by itself once a gap is complete, so typing simply goes on.
 */
export function planGaps(
  gaps: readonly GapSpec[],
  preset: PlannerPreset,
): Action[][] {
  return gaps.map((g) =>
    flatten(planKeys(g.target, preset, g.startIndent, g.after)),
  );
}

export function flatten(plans: LinePlan[]): Action[] {
  return plans.flatMap((p) => p.actions);
}
