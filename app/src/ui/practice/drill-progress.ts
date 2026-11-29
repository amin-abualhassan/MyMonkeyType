/**
 * Drill progress in the UI (Phase 2.5, D4.3): sets, solid items and the
 * drills to redo, memoised on history and content.
 */
import { useMemo } from "react";
import { useContent } from "../../content/store.ts";
import type { IndexedSnippet } from "../../content/types.ts";
import { useData } from "../../data/store.ts";
import {
  drillSets,
  itemProgress,
  type DrillSet,
  type ItemProgress,
} from "../../practice/drills.ts";
import { useSrSettings } from "./cards.ts";

export type DrillProgress = {
  sets: DrillSet[];
  items: Map<string, ItemProgress>;
  solid: Set<string>;
  /** drill unit ids, curriculum order */
  ids: string[];
};

/** The title of a drill set: the drill file's title (its first item's file). */
export function setTitles(
  snippets: readonly IndexedSnippet[],
): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of snippets) {
    if (s.kind === "drill" && !out.has(s.fileId))
      out.set(s.fileId, s.fileTitle ?? s.fileId);
  }
  return out;
}

export function useDrillProgress(): DrillProgress {
  const snippets = useContent((s) => s.snippets);
  const attempts = useData((s) => s.attempts);
  const sr = useSrSettings();
  return useMemo(() => {
    const titles = setTitles(snippets);
    const sets = drillSets(snippets, (f) => titles.get(f) ?? f);
    const ids = sets.flatMap((s) => s.items);
    const items = itemProgress(attempts, ids, sr.drillThresholds);
    const solid = new Set(
      [...items.values()].filter((p) => p.solid).map((p) => p.id),
    );
    return { sets, items, solid, ids };
  }, [snippets, attempts, sr.drillThresholds]);
}
