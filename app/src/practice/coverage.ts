/**
 * List coverage (docs/PLAN_PHASE2.md P2-7): for each problem list (NeetCode
 * 150, Blind 75, Grind 75), how many of its problems are in the library, how
 * many you have practised and how many you have mastered (fade 2, the
 * level at which a card enters review). Problems are matched by LeetCode
 * slug. Pure.
 */
import type { IndexedSnippet, ProblemList } from "../content/types.ts";
import type { SnippetStats } from "./stats.ts";

export type ListCoverage = {
  name: string;
  title: string;
  total: number;
  /** list problems with a snippet in the library */
  inLibrary: number;
  practised: number;
  mastered: number;
  /** slugs with no snippet yet */
  missing: string[];
};

/** Mastery level at which a problem counts as mastered here (fade 2). */
export const COVERAGE_MASTERED_LEVEL = 2;

export function listCoverage(
  lists: readonly ProblemList[],
  snippets: readonly IndexedSnippet[],
  stats: ReadonlyMap<string, SnippetStats>,
): ListCoverage[] {
  const bySlug = new Map<string, IndexedSnippet[]>();
  for (const s of snippets) {
    if (!s.leetcode) continue;
    const list = bySlug.get(s.leetcode.slug) ?? [];
    list.push(s);
    bySlug.set(s.leetcode.slug, list);
  }
  return lists.map((l) => {
    let inLibrary = 0;
    let practised = 0;
    let mastered = 0;
    const missing: string[] = [];
    for (const p of l.problems) {
      const units = bySlug.get(p.slug);
      if (!units) {
        missing.push(p.slug);
        continue;
      }
      inLibrary++;
      const st = units.map((u) => stats.get(u.id)).filter((x) => x);
      if (st.length) practised++;
      if (st.some((x) => x!.mastered >= COVERAGE_MASTERED_LEVEL)) mastered++;
    }
    return {
      name: l.name,
      title: l.title,
      total: l.problems.length,
      inLibrary,
      practised,
      mastered,
      missing,
    };
  });
}
