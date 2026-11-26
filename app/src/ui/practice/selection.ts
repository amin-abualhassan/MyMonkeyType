/** Hooks that connect the pure selection engine to live content and history. */
import { useMemo } from "react";
import {
  contextFor,
  selectSnippets,
  type FilterEnv,
  type PracticeSetup,
} from "../../content/filters.ts";
import { useContent } from "../../content/store.ts";
import type { IndexedSnippet } from "../../content/types.ts";
import { useData } from "../../data/store.ts";
import {
  practiceOptions,
  type PracticeOptions,
} from "../../practice/options.ts";
import {
  groupBySnippet,
  snippetStats,
  type SnippetStats,
} from "../../practice/stats.ts";

export function useStatsById(): Map<string, SnippetStats> {
  const attempts = useData((s) => s.attempts);
  const snippets = useContent((s) => s.snippets);
  const mastery = usePracticeOptions().mastery;
  return useMemo(() => {
    const hashes = new Map(snippets.map((s) => [s.id, s.hash]));
    const out = new Map<string, SnippetStats>();
    for (const [id, list] of groupBySnippet(attempts))
      out.set(id, snippetStats(list, hashes.get(id) ?? "", mastery));
    return out;
  }, [attempts, snippets, mastery]);
}

/** The configurable practice options (§4.6, §5.3). */
export function usePracticeOptions(): PracticeOptions {
  const settings = useData((s) => s.user.settings);
  return useMemo(() => practiceOptions(settings), [settings]);
}

export function useFilterEnv(): FilterEnv {
  const snippets = useContent((s) => s.snippets);
  const user = useData((s) => s.user);
  const stats = useStatsById();
  return useMemo(
    () => ({
      // read at filter time, not during render
      get now() {
        return Date.now();
      },
      context: contextFor(snippets, stats, user),
    }),
    [snippets, stats, user],
  );
}

export function useSelection(setup: PracticeSetup): {
  matching: IndexedSnippet[];
  queue: string[];
} {
  const snippets = useContent((s) => s.snippets);
  const env = useFilterEnv();
  return useMemo(
    () => selectSnippets(snippets, setup, env),
    [snippets, setup, env],
  );
}

/** Chip options for every facet, from the content itself. */
export function useFacetOptions() {
  const snippets = useContent((s) => s.snippets);
  return useMemo(() => {
    const uniq = (f: (s: IndexedSnippet) => readonly string[]) =>
      [...new Set(snippets.flatMap(f))].sort();
    return {
      kinds: uniq((s) => [s.kind]),
      paths: uniq((s) => {
        const parts = s.path.split("/");
        return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
      }),
      topics: uniq((s) => s.topics),
      patterns: uniq((s) => s.patterns),
      structures: uniq((s) => s.structures),
      tags: uniq((s) => s.tags),
      sources: uniq((s) => s.sources),
      difficulty: ["easy", "medium", "hard"],
      trend: ["improving", "flat", "declining"],
      mastered: ["none", "0", "1", "2", "3"],
    };
  }, [snippets]);
}
