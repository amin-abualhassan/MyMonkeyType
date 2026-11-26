/**
 * The "on track" rule (docs/PLAN.md §4.2), as a pure function.
 *
 * `doc` is the typed part of the editor (everything after the prefill),
 * `cursor` is relative to it, `target` is the normalised text to type.
 */
import {
  commonPrefixLength,
  indentOf,
  isBlank,
  lineStarts,
  normalize,
  rstrip,
} from "./text.ts";

export const DEFAULT_CLOSERS = ")]}\"'";

/**
 * Target lines the editor dedents by itself once they are complete
 * (`else:`, `elif …:`, `except …:`, `finally:`). Matches the
 * decreaseIndentPattern given to Monaco (editor/python-language.ts).
 */
export const DECREASE_INDENT_LINE =
  /^\s*(?:(?:elif|except)\b.*|else|finally)\s*:\s*(?:#.*)?$/;

export type EngineProfile = {
  /** characters an editor may auto-insert after the cursor */
  closers: string;
  /** the editor dedents `else:`-style lines as they are typed */
  autoDedent: boolean;
  /** spaces per indent level */
  tabSize: number;
};

export const DEFAULT_PROFILE: EngineProfile = {
  closers: DEFAULT_CLOSERS,
  autoDedent: true,
  tabSize: 4,
};

export type Cursor = { line: number; col: number };

export type EvalStatus = "on-track" | "off-track" | "complete";

/** A wrong stretch of the document, in doc coordinates (end exclusive). */
export type ErrorRange = { line: number; startCol: number; endCol: number };

export type Evaluation = {
  status: EvalStatus;
  /** target characters matched before the cursor (or up to the first divergence) */
  progressIndex: number;
  /** wrong ranges in the document, for free-mode highlighting */
  errors: ErrorRange[];
  /** auto-inserted closers waiting after the cursor */
  pendingAutoClose: string;
};

type LineCheck = { ok: boolean; matchedCol: number };

/** Rule 2: the text before the cursor on the cursor line. */
function checkBefore(
  before: string,
  targetLine: string,
  profile: EngineProfile,
): LineCheck {
  const ti = indentOf(targetLine);
  if (isBlank(before)) {
    // pending indentation (auto-indent to fix, or already dedented)
    return { ok: true, matchedCol: Math.min(before.length, ti) };
  }
  if (targetLine.startsWith(before)) {
    return { ok: true, matchedCol: before.length };
  }
  if (profile.autoDedent && DECREASE_INDENT_LINE.test(targetLine)) {
    // typing `else:` one level too deep: the editor dedents it on ':'
    const ws = indentOf(before);
    const content = before.slice(ws);
    if (
      ws - ti === profile.tabSize &&
      targetLine.slice(ti).startsWith(content)
    ) {
      return { ok: true, matchedCol: ti + content.length };
    }
  }
  return { ok: false, matchedCol: commonPrefixLength(before, targetLine) };
}

function normalizedLines(text: string): string[] {
  const n = normalize(text);
  return n === "" ? [] : n.split("\n");
}

function isComplete(docLines: string[], target: string): boolean {
  return normalizedLines(docLines.join("\n")).join("\n") === target;
}

/** Rules 3 and 4: everything after the cursor. */
function checkTail(
  tail: string,
  remainder: string,
  profile: EngineProfile,
): { ok: boolean; pending: string } {
  // Only auto-inserted closers (plus whitespace) after the cursor: they are
  // pending, each matching a later target character, in order. They may match
  // on a later target line: `foo(` at a line end gets `)` auto-inserted
  // although the target closes it lines below (DECISIONS.md, M2).
  let pos = 0;
  let pending = "";
  let closersOnly = true;
  for (const ch of tail) {
    if (ch === " " || ch === "\t" || ch === "\n") continue;
    const idx = profile.closers.includes(ch) ? remainder.indexOf(ch, pos) : -1;
    if (idx < 0) {
      closersOnly = false;
      break;
    }
    pending += ch;
    pos = idx + 1;
  }
  if (closersOnly) return { ok: true, pending };

  // the cursor is inside correct text: the whole document is still a prefix
  if (remainder.startsWith(normalize(tail))) return { ok: true, pending: "" };
  return { ok: false, pending: "" };
}

/** Wrong ranges of the document, for highlighting (cursor-aware). */
export function errorRanges(
  docLines: string[],
  cursor: Cursor,
  targetLines: string[],
  profile: EngineProfile,
): ErrorRange[] {
  const out: ErrorRange[] = [];
  docLines.forEach((line, i) => {
    const stripped = rstrip(line);
    const t = targetLines[i];
    if (isBlank(line)) return;
    if (t !== undefined && stripped === t) return;
    if (t === undefined) {
      out.push({ line: i, startCol: indentOf(line), endCol: stripped.length });
      return;
    }
    if (i === cursor.line) {
      const before = line.slice(0, cursor.col);
      const check = checkBefore(before, t, profile);
      if (!check.ok) {
        const start = Math.min(check.matchedCol, Math.max(0, cursor.col - 1));
        out.push({
          line: i,
          startCol: start,
          endCol: Math.max(cursor.col, start + 1),
        });
      }
      return;
    }
    if (i > cursor.line) {
      // pending closers moved below the cursor (Enter between brackets)
      const closersOnly = [...stripped.trim()].every((c) =>
        profile.closers.includes(c),
      );
      if (closersOnly) return;
    }
    // a line that differs from its target
    const cp = commonPrefixLength(stripped, t);
    const start = cp >= stripped.length ? Math.max(0, stripped.length - 1) : cp;
    out.push({
      line: i,
      startCol: start,
      endCol: Math.max(stripped.length, start + 1),
    });
  });
  return out;
}

export function evaluate(
  doc: string,
  cursor: Cursor,
  target: string,
  profile: EngineProfile = DEFAULT_PROFILE,
): Evaluation {
  const T = target.split("\n");
  const D = doc.replace(/\r\n?/g, "\n").split("\n");
  const result = evaluateRules(D, T, target, cursor, profile);
  // Complete = the text matches and no auto-inserted closer is still waiting
  // to be typed over (§4.2).
  if (
    isComplete(D, target) &&
    !(result.status === "on-track" && result.pendingAutoClose !== "")
  ) {
    return {
      status: "complete",
      progressIndex: target.length,
      errors: [],
      pendingAutoClose: "",
    };
  }
  return result;
}

function evaluateRules(
  D: string[],
  T: string[],
  target: string,
  cursor: Cursor,
  profile: EngineProfile,
): Evaluation {
  const starts = lineStarts(T);
  const cl = Math.max(0, Math.min(cursor.line, D.length - 1));
  const docLine = D[cl]!;
  const cc = Math.max(0, Math.min(cursor.col, docLine.length));
  const errors = () => errorRanges(D, { line: cl, col: cc }, T, profile);
  const offTrack = (progressIndex: number): Evaluation => ({
    status: "off-track",
    progressIndex,
    errors: errors(),
    pendingAutoClose: "",
  });

  // rule 1: completed lines before the cursor line
  for (let i = 0; i < cl; i++) {
    const t = T[i];
    if (t === undefined || rstrip(D[i]!) !== t) {
      const cp = t === undefined ? 0 : commonPrefixLength(rstrip(D[i]!), t);
      return offTrack(
        Math.min((starts[i] ?? target.length) + cp, target.length),
      );
    }
  }
  const t = T[cl];
  if (t === undefined) return offTrack(target.length);

  // rule 2: the cursor line up to the cursor
  const before = docLine.slice(0, cc);
  const check = checkBefore(before, t, profile);
  const progressIndex = starts[cl]! + check.matchedCol;
  if (!check.ok) return offTrack(progressIndex);

  // rules 3 and 4: after the cursor, only pending closers (or the finished rest)
  const after = docLine.slice(cc);
  const tail = [after, ...D.slice(cl + 1)].join("\n");
  const tailCheck = checkTail(tail, target.slice(progressIndex), profile);
  if (!tailCheck.ok) return offTrack(progressIndex);

  return {
    status: "on-track",
    progressIndex,
    errors: [],
    pendingAutoClose: tailCheck.pending,
  };
}
