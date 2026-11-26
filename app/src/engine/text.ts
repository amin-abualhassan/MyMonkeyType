/** Small text helpers shared by the engine (pure, no DOM). */

export function rstrip(s: string): string {
  return s.replace(/[ \t]+$/, "");
}

export function isBlank(s: string): boolean {
  return /^[ \t]*$/.test(s);
}

export function indentOf(s: string): number {
  return s.length - s.replace(/^[ \t]+/, "").length;
}

export function commonPrefixLength(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  let i = 0;
  while (i < n && a[i] === b[i]) i++;
  return i;
}

/** §4.1 normalisation: LF, tabs → 4 spaces, no trailing whitespace, no trailing blank lines. */
export function normalize(text: string): string {
  const lines = text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => rstrip(l.replaceAll("\t", "    ")));
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  return lines.join("\n");
}

/** Offsets of each line start in `lines.join("\n")`. */
export function lineStarts(lines: readonly string[]): number[] {
  const starts: number[] = [];
  let at = 0;
  for (const l of lines) {
    starts.push(at);
    at += l.length + 1;
  }
  return starts;
}

/** Target offset -> {line, col}. */
export function offsetToPos(
  lines: readonly string[],
  offset: number,
): { line: number; col: number } {
  let rest = offset;
  for (let i = 0; i < lines.length; i++) {
    const len = lines[i]!.length;
    if (rest <= len) return { line: i, col: rest };
    rest -= len + 1;
  }
  const last = lines.length - 1;
  return { line: last, col: lines[last]?.length ?? 0 };
}
