/**
 * Locked ranges (docs/PLAN_PHASE2.md P2-1.1): read-only stretches of the
 * text, pre-inserted in the editor, with editable gaps between them. Phase
 * 1's prefill is the special case "one locked range at the start".
 *
 * Pure. The editor keeps where each gap sits in its document (gap ranges,
 * moved by every edit), and checks each gap with the §4.2 rules against its
 * own target substring.
 */
import {
  DEFAULT_PROFILE,
  evaluate,
  type Cursor,
  type EngineProfile,
  type ErrorRange,
  type Evaluation,
} from "./evaluate.ts";
import { indentOf, lineStarts, normalize, offsetToPos } from "./text.ts";

/** An editable stretch [start, end) of the layout text. */
export type Gap = { start: number; end: number };

export type LockedLayout = {
  /** everything the editor holds once every gap is typed */
  text: string;
  /** editable stretches of `text`, sorted, never touching (locked text between) */
  gaps: Gap[];
  /** line of `text` where the snippet's typed region starts; recorded positions are relative to it */
  originLine: number;
};

/** Where a gap sits in the editor document right now (doc offsets). */
export type DocRange = { start: number; end: number };

/** One edit, as Monaco reports it (offsets in the document before the edit). */
export type TextChange = { offset: number; length: number; text: string };

// ---- building layouts ---------------------------------------------------------

/**
 * Phase 1: the prefill (if shown) is locked, the target is one gap. With the
 * prefill off, everything is typed.
 */
export function prefillLayout(
  prefill: string,
  target: string,
  showPrefill: boolean,
): LockedLayout {
  if (showPrefill && prefill !== "") {
    const text = `${prefill}\n${target}`;
    return {
      text,
      gaps: [{ start: prefill.length + 1, end: text.length }],
      originLine: prefill.split("\n").length,
    };
  }
  const text = prefill ? normalize(`${prefill}\n${target}`) : target;
  return { text, gaps: [{ start: 0, end: text.length }], originLine: 0 };
}

/**
 * Gaps given as offsets into the target (the prefill, if any, stays locked in
 * front). Overlapping or touching ranges are merged; empty ones dropped.
 */
export function rangesLayout(
  prefill: string,
  target: string,
  ranges: readonly Gap[],
): LockedLayout {
  const head = prefill === "" ? "" : `${prefill}\n`;
  const sorted = ranges
    .map((r) => trimGap(target, r))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start);
  const merged: Gap[] = [];
  for (const r of sorted) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else merged.push({ ...r });
  }
  return {
    text: head + target,
    gaps: merged.map((r) => ({
      start: r.start + head.length,
      end: r.end + head.length,
    })),
    originLine: head === "" ? 0 : prefill.split("\n").length,
  };
}

/**
 * A gap never starts with a line break or with spaces in the middle of a
 * line, and never ends with blank text: nothing typed could ever complete it
 * (trailing blank lines and spaces are normalised away).
 */
function trimGap(target: string, r: Gap): Gap {
  let start = Math.max(0, Math.min(target.length, r.start));
  let end = Math.max(start, Math.min(target.length, r.end));
  while (end > start && /\s/.test(target[end - 1]!)) end--;
  while (start < end) {
    const c = target[start]!;
    const lineStart = start === 0 || target[start - 1] === "\n";
    if (c === "\n" || (c === " " && !lineStart)) start++;
    else if (c === " " && lineStart) {
      // indentation stays in a gap that starts a line, unless the line is blank
      const nl = target.indexOf("\n", start);
      const line = target.slice(start, nl < 0 || nl > end ? end : nl);
      if (line.trim() !== "") break;
      start += line.length;
    } else break;
  }
  return { start, end };
}

/** Target lines [first, last] (0-based, inclusive) typed; the rest locked. */
export function linesLayout(
  prefill: string,
  target: string,
  first: number,
  last: number,
): LockedLayout {
  const lines = target.split("\n");
  let a = Math.max(0, Math.min(first, lines.length - 1));
  let b = Math.max(a, Math.min(last, lines.length - 1));
  // only blank lines (between two functions, say) would leave nothing to
  // type and an attempt that can't finish: take in the next line with code
  // (else the one before)
  const blank = (i: number) => lines[i]!.trim() === "";
  let allBlank = true;
  for (let i = a; i <= b; i++) if (!blank(i)) allBlank = false;
  if (allBlank) {
    let j = b + 1;
    while (j < lines.length && blank(j)) j++;
    if (j < lines.length) b = j;
    else {
      let i = a - 1;
      while (i >= 0 && blank(i)) i--;
      if (i >= 0) a = i;
    }
  }
  const starts = lineStarts(lines);
  return rangesLayout(prefill, target, [
    { start: starts[a]!, end: starts[b]! + lines[b]!.length },
  ]);
}

// ---- the document -------------------------------------------------------------

export function atLineStart(text: string, offset: number): boolean {
  return offset === 0 || text[offset - 1] === "\n";
}

/**
 * What a gap holds before anything is typed: a gap that starts a line gets
 * that line's indentation pre-typed (Phase 1's prefill did the same).
 */
export function gapInitial(layout: LockedLayout, k: number): string {
  const g = layout.gaps[k]!;
  if (!atLineStart(layout.text, g.start)) return "";
  const nl = layout.text.indexOf("\n", g.start);
  const firstLine = layout.text.slice(
    g.start,
    nl < 0 || nl > g.end ? g.end : nl,
  );
  return " ".repeat(indentOf(firstLine));
}

/** The editor's starting text and where each gap sits in it. */
export function initialDoc(layout: LockedLayout): {
  doc: string;
  ranges: DocRange[];
} {
  let doc = "";
  let at = 0;
  const ranges: DocRange[] = [];
  layout.gaps.forEach((g, k) => {
    doc += layout.text.slice(at, g.start);
    const init = gapInitial(layout, k);
    ranges.push({ start: doc.length, end: doc.length + init.length });
    doc += init;
    at = g.end;
  });
  doc += layout.text.slice(at);
  return { doc, ranges };
}

/** The locked text between gaps, in order: before gap 0, …, after the last gap. */
export function lockedParts(layout: LockedLayout): string[] {
  const out: string[] = [];
  let at = 0;
  for (const g of layout.gaps) {
    out.push(layout.text.slice(at, g.start));
    at = g.end;
  }
  out.push(layout.text.slice(at));
  return out;
}

/**
 * Moves the gap ranges through edits. Every edit must lie inside one gap
 * (inserting at either edge of a gap belongs to that gap); otherwise it
 * touched locked text and the result is null. Returns the gaps edited.
 */
export function mapRanges(
  ranges: readonly DocRange[],
  changes: readonly TextChange[],
): { ranges: DocRange[]; edited: number[] } | null {
  const out = ranges.map((r) => ({ ...r }));
  const edited = new Set<number>();
  // Monaco reports the edits of one event from the end of the document
  // backwards (each in the coordinates before the event); applying them in
  // that order keeps every offset valid
  const ordered = [...changes].sort((a, b) => b.offset - a.offset);
  for (const c of ordered) {
    const k = out.findIndex(
      (r) => r.start <= c.offset && c.offset + c.length <= r.end,
    );
    if (k < 0) return null;
    const delta = c.text.length - c.length;
    out[k]!.end += delta;
    for (let j = k + 1; j < out.length; j++) {
      out[j]!.start += delta;
      out[j]!.end += delta;
    }
    edited.add(k);
  }
  return { ranges: out, edited: [...edited].sort((a, b) => a - b) };
}

/** The gap the caret is in (edges included), or -1 inside locked text. */
export function gapAt(ranges: readonly DocRange[], offset: number): number {
  return ranges.findIndex((r) => r.start <= offset && offset <= r.end);
}

// ---- checking a gap -------------------------------------------------------------

export type GapContext = {
  /** the gap starts a line: its leading whitespace is pending indentation (§4.2 rule 2) */
  lineStart: boolean;
  /** document column where the gap starts (locked text before it on its line) */
  startCol: number;
  /** locked text follows the gap: no extra lines may trail it */
  followedByLocked: boolean;
  /** locked text follows on the gap's last line: no extra spaces may trail it */
  endsMidLine: boolean;
};

export function gapContext(
  layout: LockedLayout,
  k: number,
  doc: string,
  ranges: readonly DocRange[],
): GapContext {
  const g = layout.gaps[k]!;
  const r = ranges[k]!;
  const lineStart = atLineStart(layout.text, g.start);
  const docLineStart = doc.lastIndexOf("\n", r.start - 1) + 1;
  const followedByLocked = g.end < layout.text.length;
  return {
    lineStart,
    startCol: lineStart ? 0 : r.start - docLineStart,
    followedByLocked,
    endsMidLine: followedByLocked && layout.text[g.end] !== "\n",
  };
}

/** Stands in for the locked text before a mid-line gap: never typed, never blank. */
const LOCKED_CHAR = "\u0000";

/**
 * §4.2 for one gap. `doc` and `target` are the gap's own text, `cursor` is
 * relative to the gap (line 0 = the gap's first line, columns counted from
 * the gap start on that line). Returned columns are document columns (on line
 * 0 they include the locked text before the gap); `progressIndex` is an
 * offset into `target`.
 */
export function evaluateGap(
  doc: string,
  cursor: Cursor,
  target: string,
  ctx: GapContext,
  profile: EngineProfile = DEFAULT_PROFILE,
): Evaluation {
  // a gap that starts mid-line: the locked text before it is matched by
  // placeholder characters, so its leading spaces are never "pending
  // indentation" and error columns land where they are in the document
  const p = ctx.lineStart ? "" : LOCKED_CHAR.repeat(ctx.startCol);
  const c =
    cursor.line === 0 ? { line: 0, col: cursor.col + p.length } : cursor;
  const ev = evaluate(p + doc, c, p + target, profile);
  const progressIndex = Math.max(
    0,
    Math.min(target.length, ev.progressIndex - p.length),
  );
  if (ev.status === "complete" && ctx.followedByLocked) {
    // locked text comes next: an extra line, or extra spaces before text on
    // the same line, would push it out of place
    const d = doc.replace(/\r\n?/g, "\n").split("\n");
    const t = target.split("\n");
    const last = t.length - 1;
    const pad = (line: number) => (line === 0 ? p.length : 0);
    if (d.length > t.length) {
      const extra = d[t.length] ?? "";
      return offTrackAt(target, {
        line: t.length,
        startCol: 0,
        endCol: Math.max(1, extra.length),
      });
    }
    if (ctx.endsMidLine && (d[last] ?? "") !== t[last]) {
      const from = pad(last) + t[last]!.length;
      return offTrackAt(target, {
        line: last,
        startCol: from,
        endCol: Math.max(from + 1, pad(last) + (d[last] ?? "").length),
      });
    }
  }
  return { ...ev, progressIndex };
}

function offTrackAt(target: string, error: ErrorRange): Evaluation {
  return {
    status: "off-track",
    progressIndex: target.length,
    errors: [error],
    pendingAutoClose: "",
  };
}

// ---- the whole layout -------------------------------------------------------------

export type GapState = {
  evaluation: Evaluation;
  complete: boolean;
};

export type LayoutEvaluation = {
  status: Evaluation["status"];
  gaps: GapState[];
  /** gap holding the caret, or -1 */
  cursorGap: number;
  /** first gap not complete (everything before it is in place), or gaps.length */
  frontier: number;
  /** characters of the gap targets done: complete gaps in full, others up to their progress */
  progress: number;
};

/** The gap's target text. */
export function gapTarget(layout: LockedLayout, k: number): string {
  const g = layout.gaps[k]!;
  return layout.text.slice(g.start, g.end);
}

/** The caret relative to gap k (its line, and the column from the gap start on line 0). */
export function gapCursor(
  doc: string,
  range: DocRange,
  offset: number,
): Cursor {
  const inside = doc.slice(range.start, Math.max(range.start, offset));
  const nl = inside.lastIndexOf("\n");
  const line = inside.split("\n").length - 1;
  return { line, col: nl < 0 ? inside.length : inside.length - nl - 1 };
}

/** Checks one gap of the document (caret inside it, else at its end). */
export function evaluateGapIn(
  layout: LockedLayout,
  k: number,
  doc: string,
  ranges: readonly DocRange[],
  cursorOffset: number | null,
  profile: EngineProfile = DEFAULT_PROFILE,
  /** the gap's target as typed so far allows (D2.4 quote style); same length */
  target: string = gapTarget(layout, k),
): GapState {
  const r = ranges[k]!;
  const at =
    cursorOffset !== null && cursorOffset >= r.start && cursorOffset <= r.end
      ? cursorOffset
      : r.end;
  const evaluation = evaluateGap(
    doc.slice(r.start, r.end),
    gapCursor(doc, r, at),
    target,
    gapContext(layout, k, doc, ranges),
    profile,
  );
  return { evaluation, complete: evaluation.status === "complete" };
}

/** Combines per-gap states into the layout's status. */
export function combineGaps(
  layout: LockedLayout,
  gaps: readonly GapState[],
  cursorGap: number,
): LayoutEvaluation {
  let frontier = gaps.findIndex((g) => !g.complete);
  if (frontier < 0) frontier = gaps.length;
  const status: Evaluation["status"] =
    frontier === gaps.length
      ? "complete"
      : gaps.some((g) => g.evaluation.status === "off-track")
        ? "off-track"
        : "on-track";
  let progress = 0;
  gaps.forEach((g, k) => {
    const len = layout.gaps[k]!.end - layout.gaps[k]!.start;
    progress += g.complete ? len : Math.min(len, g.evaluation.progressIndex);
  });
  return { status, gaps: [...gaps], cursorGap, frontier, progress };
}

export function evaluateLayout(
  layout: LockedLayout,
  doc: string,
  ranges: readonly DocRange[],
  cursorOffset: number,
  profile: EngineProfile = DEFAULT_PROFILE,
): LayoutEvaluation {
  const gaps = layout.gaps.map((_, k) =>
    evaluateGapIn(layout, k, doc, ranges, cursorOffset, profile),
  );
  return combineGaps(layout, gaps, gapAt(ranges, cursorOffset));
}

// ---- positions ------------------------------------------------------------------

/** Text offset -> position relative to the snippet's typed region (what attempts record). */
export function recordedPos(
  layout: LockedLayout,
  textOffset: number,
): { line: number; col: number } {
  const p = offsetToPos(layout.text.split("\n"), textOffset);
  return { line: Math.max(0, p.line - layout.originLine), col: p.col };
}

/** Gap error ranges (gap lines, document columns) -> document lines. */
export function docErrors(
  doc: string,
  range: DocRange,
  errors: readonly ErrorRange[],
): ErrorRange[] {
  const line0 = doc.slice(0, range.start).split("\n").length - 1;
  return errors.map((e) => ({ ...e, line: e.line + line0 }));
}

/** Characters of the gap targets without leading indentation (for CPM). */
export function effectiveGapChars(layout: LockedLayout): number {
  let n = 0;
  layout.gaps.forEach((g) => {
    const t = layout.text.slice(g.start, g.end);
    const lines = t.split("\n");
    lines.forEach((l, i) => {
      const lineStart = i > 0 || atLineStart(layout.text, g.start);
      n += l.length - (lineStart ? indentOf(l) : 0);
    });
    n += lines.length - 1;
  });
  return n;
}
