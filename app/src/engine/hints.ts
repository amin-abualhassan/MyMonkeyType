/** Hints (§4.5): which target characters a hint reveals. Pure. */

export type TargetRange = { start: number; end: number };

const OPERATORS = [
  "**=",
  "//=",
  ">>=",
  "<<=",
  "->",
  ":=",
  "==",
  "!=",
  "<=",
  ">=",
  "//",
  "**",
  "+=",
  "-=",
  "*=",
  "/=",
  "%=",
  "&=",
  "|=",
  "^=",
  "<<",
  ">>",
];

/** Skip whitespace (including line breaks and indentation) from `at`. */
function skipSpace(target: string, at: number): number {
  let i = at;
  while (i < target.length && /\s/.test(target[i]!)) i++;
  return i;
}

/** The next token after the user's position (identifier, number, operator or one symbol). */
export function nextTokenRange(
  target: string,
  progress: number,
): TargetRange | null {
  const start = skipSpace(target, progress);
  if (start >= target.length) return null;
  const rest = target.slice(start);
  const word = /^(?:[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?)/.exec(rest);
  if (word) return { start, end: start + word[0].length };
  const op = OPERATORS.find((o) => rest.startsWith(o));
  return { start, end: start + (op?.length ?? 1) };
}

/** The rest of the current target line (or the next line when at a line end). */
export function restOfLineRange(
  target: string,
  progress: number,
): TargetRange | null {
  const nlAt = target.indexOf("\n", progress);
  const lineEnd = nlAt < 0 ? target.length : nlAt;
  // only whitespace left on this line (or inside its indentation): use the next text
  const start = /^\s*$/.test(target.slice(progress, lineEnd))
    ? skipSpace(target, progress)
    : progress +
      (/^\s*/.exec(target.slice(progress, lineEnd))?.[0].length ?? 0);
  if (start >= target.length) return null;
  const nl = target.indexOf("\n", start);
  return { start, end: nl < 0 ? target.length : nl };
}
