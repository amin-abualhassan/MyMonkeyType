/**
 * Builds a sprint's or a symbol drill's items when the stream starts and
 * hands them to the StreamView (docs/PLAN_PHASE2.md P2-4).
 */
import { useState } from "react";
import {
  DEFAULT_DRILL,
  DEFAULT_SESSION,
  DEFAULT_STREAM,
  practiceModeOf,
  selectSnippets,
  type FilterEnv,
  type PracticeFilters,
  type PracticeSetup,
  type SessionSettings,
  type StreamSize,
} from "../../content/filters.ts";
import { withSetup } from "../../content/setup-url.ts";
import { useContent } from "../../content/store.ts";
import type { IndexedSnippet } from "../../content/types.ts";
import type { AttemptRecord, SprintRecord } from "../../data/schema.ts";
import { useData } from "../../data/store.ts";
import { prng, type FadeLevel } from "../../engine/fade.ts";
import { planDrill } from "../../practice/symbol-drill.ts";
import { weakSymbols } from "../../practice/weak-symbols.ts";
import type { AttemptSettings } from "./AttemptView.tsx";
import { useFilterEnv } from "./selection.ts";
import { StreamView, type StreamItem } from "./StreamView.tsx";

/** The run queue entry of a stream (it isn't a snippet). */
export const STREAM_ID_PREFIX = "stream:";
export const isStreamId = (id: string | null) =>
  id !== null && id.startsWith(STREAM_ID_PREFIX);
export function isStreamMode(s: SessionSettings): boolean {
  const m = practiceModeOf(s);
  return m === "sprint" || m === "symbol-drill";
}

/** P2-4.1: with no filters of its own, a sprint takes idioms and gotchas of at most 6 lines. */
export const DEFAULT_SPRINT_FILTERS: PracticeFilters = {
  kinds: { values: { idiom: "include", gotcha: "include" }, mode: "any" },
  typedLines: { max: 6 },
};

/** Enough items for a timed stream (it cycles if the source is small). */
const TIMED_ITEMS = 200;

function hashText(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

function itemCount(size: StreamSize): number {
  return size.kind === "items" ? size.n : TIMED_ITEMS;
}

export function sprintItems(
  snippets: readonly IndexedSnippet[],
  setup: PracticeSetup,
  env: FilterEnv,
): { items: StreamItem[]; source: string; sourceLabel: string } {
  const own = Object.keys(setup.filters).length > 0;
  const filters = own ? setup.filters : DEFAULT_SPRINT_FILTERS;
  const pick = selectSnippets(
    snippets,
    { ...setup, filters, session: { ...setup.session, size: { kind: "all" } } },
    env,
  ).matching;
  // curriculum order (the default) would always start the same way: shuffle
  const order = [...pick];
  if (setup.sort === "curriculum") {
    const rand = prng(setup.seed * 7919 + pick.length);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
  }
  const n = itemCount(setup.session.stream ?? DEFAULT_STREAM);
  const items: StreamItem[] = [];
  for (let i = 0; order.length > 0 && i < n; i++) {
    const s = order[i % order.length]!;
    items.push({
      key: `${i}:${s.id}`,
      title: s.title,
      prompt: s.prompt,
      snippetId: s.id,
      snippet: { id: s.id, prefill: s.prefill, target: s.target, hash: s.hash },
      ...(s.recall ? { recall: true } : {}),
      ...(s.kind === "drill" ? { syntaxDrill: true } : {}),
      ...(s.alternatives?.length ? { alternatives: s.alternatives } : {}),
    });
  }
  const source = own
    ? withSetup(new URLSearchParams(), {
        ...setup,
        session: DEFAULT_SESSION,
        seed: 1,
      }).toString()
    : "default";
  return {
    items,
    source,
    sourceLabel: own ? "this setup" : "idioms and gotchas",
  };
}

export function drillItems(
  snippets: readonly IndexedSnippet[],
  attempts: readonly AttemptRecord[],
  session: SessionSettings,
  seed: number,
  now: number,
): { items: StreamItem[]; note: string | null; symbols: string[] } {
  const byId = new Map(snippets.map((s) => [s.id, s]));
  const weak = weakSymbols(attempts, (id) => byId.get(id), { now });
  const drill = session.drill ?? DEFAULT_DRILL;
  const plan = planDrill(weak, snippets, {
    count: itemCount(session.stream ?? DEFAULT_STREAM),
    realShare: drill.realShare,
    k: drill.k,
    seed,
  });
  return {
    note: plan.note,
    symbols: plan.symbols,
    items: plan.items.map((it, i) => {
      const from = byId.get(it.source);
      return {
        key: `${i}:${it.text}`,
        title: from ? `from ${from.title}` : "template",
        prompt: null,
        snippetId: "symbol-drill",
        snippet: {
          id: "symbol-drill",
          prefill: "",
          target: it.text,
          hash: hashText(it.text),
        },
        drill: it,
      };
    }),
  };
}

type Props = {
  setup: PracticeSetup;
  settings: AttemptSettings;
  sessionId: string | null;
  recipeRunId?: string;
  /** a recipe's timed step: time already used before a resume */
  usedMs?: number;
  /** a recipe step's stream id (kept across a reload) */
  streamId?: string;
  onUsed?: (ms: number) => void;
  onDone?: (r: SprintRecord) => void;
  onAgain: () => void;
};

export function StreamHost(p: Props) {
  const snippets = useContent((s) => s.snippets);
  const env = useFilterEnv();
  const mode =
    practiceModeOf(p.setup.session) === "symbol-drill"
      ? "symbol-drill"
      : "sprint";
  // fixed when the stream starts
  const [built] = useState(() => {
    if (mode === "sprint") {
      const sp = sprintItems(snippets, p.setup, env);
      return { ...sp, note: null as string | null };
    }
    const d = drillItems(
      snippets,
      useData.getState().attempts,
      p.setup.session,
      p.setup.seed + (Date.now() % 100_000),
      Date.now(),
    );
    return {
      items: d.items,
      note: d.note,
      source: "symbol-drill",
      sourceLabel: `symbols ${d.symbols.join(" ")}`,
    };
  });
  const fade = p.setup.session.fade;
  // P2-4.1: a sprint's fade defaults to 0 (auto would hide idioms you've
  // only just met); drills are never faded
  const fadeLevel: FadeLevel = mode === "sprint" && fade !== "auto" ? fade : 0;
  return (
    <StreamView
      mode={mode}
      items={built.items}
      size={p.setup.session.stream ?? DEFAULT_STREAM}
      settings={p.settings}
      fadeLevel={fadeLevel}
      fadeAuto={mode === "sprint" && fade === "auto"}
      source={built.source}
      sourceLabel={built.sourceLabel}
      note={built.note}
      sessionId={p.sessionId}
      {...(p.recipeRunId ? { recipeRunId: p.recipeRunId } : {})}
      {...(p.onDone ? { onDone: p.onDone } : {})}
      {...(p.usedMs !== undefined ? { usedMs: p.usedMs } : {})}
      {...(p.streamId ? { streamId: p.streamId } : {})}
      {...(p.onUsed ? { onUsed: p.onUsed } : {})}
      onAgain={p.onAgain}
    />
  );
}
