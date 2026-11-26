/**
 * Fuzzy matching for the command palette: query characters must appear in
 * order; consecutive runs and word starts score higher. Null = no match.
 */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  let score = 0;
  let ti = 0;
  let run = 0;
  for (const ch of q) {
    if (ch === " ") continue;
    const at = t.indexOf(ch, ti);
    if (at < 0) return null;
    const wordStart = at === 0 || /[\s\-_./:·]/.test(t[at - 1]!);
    run = at === ti ? run + 1 : 1;
    score += 1 + run * 2 + (wordStart ? 6 : 0) - Math.min(at - ti, 10) * 0.2;
    ti = at + 1;
  }
  // prefer shorter texts and exact substrings
  if (t.includes(q)) score += 10;
  return score - text.length * 0.01;
}

export function fuzzyFilter<T>(
  query: string,
  items: readonly T[],
  text: (item: T) => string,
): T[] {
  return items
    .map((item, i) => ({ item, i, s: fuzzyScore(query, text(item)) }))
    .filter((x): x is { item: T; i: number; s: number } => x.s !== null)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.item);
}
