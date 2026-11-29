/** Hooks that connect the pure selection engine to live content and history. */
import { setTitles, useDrillProgress } from "./drill-progress.ts";
import { DRILL_TYPES } from "../../content/types.ts";
import {
  drillOptions,
  type DrillOptions,
} from "../../practice/drill-options.ts";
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
import { hasStrugglingLines, lineScores } from "../../practice/worst-lines.ts";
import { masteredLevel } from "../../practice/mastery.ts";
import { sinceForget, useCards, useSrEvents } from "./cards.ts";

/** P2-2: snippets with a struggling line (the chunks filter), from history. */
export function useStruggling(): ReadonlySet<string> {
  const attempts = useData((s) => s.attempts);
  const snippets = useContent((s) => s.snippets);
  return useMemo(() => {
    const byId = new Map(snippets.map((s) => [s.id, s]));
    const out = new Set<string>();
    // recency relative to the latest attempt (pure: no clock in render)
    const now = attempts.reduce(
      (m, a) => Math.max(m, Date.parse(a.finishedAt)),
      0,
    );
    for (const [id, list] of groupBySnippet(attempts)) {
      const s = byId.get(id);
      if (s && hasStrugglingLines(lineScores(s, list, { now }))) out.add(id);
    }
    return out;
  }, [attempts, snippets]);
}

export function useStatsById(): Map<string, SnippetStats> {
  const attempts = useData((s) => s.attempts);
  const snippets = useContent((s) => s.snippets);
  const mastery = usePracticeOptions().mastery;
  const events = useSrEvents();
  return useMemo(() => {
    const hashes = new Map(snippets.map((s) => [s.id, s.hash]));
    const out = new Map<string, SnippetStats>();
    for (const [id, list] of groupBySnippet(attempts)) {
      const st = snippetStats(list, hashes.get(id) ?? "", mastery);
      // P2-5.2 "forget mastery": the lines ladder starts over
      const forgotten = events.some(
        (e) => e.cardId === id && e.type === "forget-mastery",
      );
      out.set(
        id,
        forgotten
          ? {
              ...st,
              mastered: masteredLevel(sinceForget(list, events, id), mastery),
            }
          : st,
      );
    }
    return out;
  }, [attempts, snippets, mastery, events]);
}

/** The configurable practice options (§4.6, §5.3). */
/** Phase 2.5: either quote style, expected output before typing. */
export function useDrillOptions(): DrillOptions {
  const settings = useData((s) => s.user.settings);
  return useMemo(() => drillOptions(settings), [settings]);
}

export function usePracticeOptions(): PracticeOptions {
  const settings = useData((s) => s.user.settings);
  return useMemo(() => practiceOptions(settings), [settings]);
}

export function useFilterEnv(): FilterEnv {
  const snippets = useContent((s) => s.snippets);
  const user = useData((s) => s.user);
  const stats = useStatsById();
  const struggling = useStruggling();
  const cards = useCards();
  const drills = useDrillProgress();
  return useMemo(
    () => ({
      // read at filter time, not during render
      get now() {
        return Date.now();
      },
      context: contextFor(snippets, stats, user, {
        struggling,
        card: cards.card,
        solid: drills.solid,
      }),
    }),
    [snippets, stats, user, struggling, cards, drills],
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
      // Phase 2.5 drills: types present, and drill sets in curriculum order
      drillTypes: DRILL_TYPES.filter((t) =>
        snippets.some((s) => s.drillType === t),
      ),
      drillSets: [
        ...new Set(
          [...snippets]
            .filter((s) => s.kind === "drill")
            .sort((a, b) => a.order - b.order)
            .map((s) => s.fileId),
        ),
      ],
      drillSetTitles: setTitles(snippets),
    };
  }, [snippets]);
}
