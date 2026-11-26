/** Fade levels (§4.5): which target lines the ghost hides. Pure. */
import { isBlank } from "./text.ts";

export const FADE_LEVELS = [0, 1, 2, 3] as const;
export type FadeLevel = (typeof FADE_LEVELS)[number];

/** Share of non-trivial lines hidden at level 1. */
export const LEVEL1_SHARE = 0.35;

/**
 * Lines kept visible at level 2 (the outline): definitions and
 * control-flow headers. `except`/`finally` count as control-flow headers.
 */
const OUTLINE =
  /^(?:@|(?:async\s+)?def\b|class\b|(?:async\s+)?for\b|while\b|if\b|elif\b|else\b|try\b|except\b|finally\b|(?:async\s+)?with\b|return\b)/;

/** Lines too short to be worth hiding (closers, bare keywords). */
const TRIVIAL =
  /^(?:[)\]}:,]+|else:|try:|finally:|pass|break|continue|return)$/;

export function isTrivialLine(line: string): boolean {
  const content = line.trim();
  return content.length < 3 || TRIVIAL.test(content);
}

export function isOutlineLine(line: string): boolean {
  return OUTLINE.test(line.trim());
}

/** Small deterministic PRNG (mulberry32), so a seed reproduces an attempt. */
export function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** For each target line: is its ghost hidden at this fade level? */
export function fadeHiddenLines(
  target: string,
  level: FadeLevel,
  seed: number,
): boolean[] {
  const lines = target.split("\n");
  switch (level) {
    case 0:
      return lines.map(() => false);
    case 3:
      return lines.map((l) => !isBlank(l));
    case 2:
      return lines.map((l) => !isBlank(l) && !isOutlineLine(l));
    case 1: {
      const candidates = lines
        .map((l, i) => i)
        .filter((i) => i > 0 && !isTrivialLine(lines[i]!));
      const count = Math.round(candidates.length * LEVEL1_SHARE);
      const rand = prng(seed);
      // partial Fisher-Yates: the first `count` entries are a random sample
      for (let k = 0; k < count; k++) {
        const j = k + Math.floor(rand() * (candidates.length - k));
        [candidates[k], candidates[j]] = [candidates[j]!, candidates[k]!];
      }
      const hidden = new Set(candidates.slice(0, count));
      return lines.map((_, i) => hidden.has(i));
    }
  }
}
