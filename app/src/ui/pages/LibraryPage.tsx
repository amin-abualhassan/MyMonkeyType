import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { matches, type PracticeFilters } from "../../content/filters.ts";
import { decodeSetup, withSetup } from "../../content/setup-url.ts";
import { useContent } from "../../content/store.ts";
import type { IndexedSnippet } from "../../content/types.ts";
import { toggleMark, updateUser, useData } from "../../data/store.ts";
import { pythonTokenizerReady, tokenizePython } from "../../editor/theme.ts";
import { monacoTheme, tokenStyle } from "../../theme/monaco-theme.ts";
import { DEFAULT_PALETTE, getPalette } from "../../theme/palette.ts";
import { useEffectiveAppearance } from "../appearance.ts";
import { fmt } from "../../practice/record.ts";
import type { SnippetStats } from "../../practice/stats.ts";
import { FilterSections } from "../components/FilterSections.tsx";
import { chunkQuery, requestStart } from "../practice/run-actions.ts";
import { useLineSelect } from "../components/LineSelect.ts";
import { CardDrawer, dueLabel } from "../library/CardDrawer.tsx";
import { DrillSetsView } from "../library/DrillSetsView.tsx";
import { ConceptsView } from "../library/ConceptsView.tsx";
import { useCards, useSrEvents } from "../practice/cards.ts";
import { coverageQuery, useListCoverage } from "../stats/ListCoveragePanel.tsx";
import type { DerivedCard } from "../../practice/srs.ts";
import { useFilterEnv, useStatsById } from "../practice/selection.ts";
import { InlineText } from "../components/PromptText.tsx";

type Col =
  | "title"
  | "kind"
  | "difficulty"
  | "mastery"
  | "attempts"
  | "cpm"
  | "accuracy"
  | "last"
  // spaced repetition (P2-5.3)
  | "state"
  | "due"
  | "retr";

/** user.json settings key: show the spaced-repetition columns */
export const CARD_COLUMNS_KEY = "libraryCardColumns";
const CARD_COLS: ReadonlySet<Col> = new Set<Col>(["state", "due", "retr"]);

const COLUMNS: { col: Col; label: string; numeric?: boolean }[] = [
  { col: "title", label: "title" },
  { col: "kind", label: "kind" },
  { col: "difficulty", label: "difficulty" },
  { col: "mastery", label: "mastered", numeric: true },
  { col: "attempts", label: "attempts", numeric: true },
  { col: "cpm", label: "best cpm", numeric: true },
  { col: "accuracy", label: "best acc", numeric: true },
  { col: "last", label: "last practised", numeric: true },
  { col: "state", label: "card" },
  { col: "due", label: "due", numeric: true },
  { col: "retr", label: "recall", numeric: true },
];
const STATE_ORDER = {
  review: 0,
  learning: 1,
  new: 2,
  buried: 3,
  suspended: 4,
} as const;
const DIFFICULTY = { easy: 0, medium: 1, hard: 2 } as const;

function sortValue(
  s: IndexedSnippet,
  st: SnippetStats | undefined,
  col: Col,
  card: DerivedCard | null = null,
): number | string {
  switch (col) {
    case "title":
      return s.title.toLowerCase();
    case "kind":
      return s.kind;
    case "difficulty":
      return DIFFICULTY[s.difficulty];
    case "mastery":
      return st?.mastered ?? -2;
    case "attempts":
      return st?.attempts ?? 0;
    case "cpm":
      return st?.bestCpm ?? -1;
    case "accuracy":
      return st?.bestAccuracy ?? -1;
    case "last":
      return st?.lastPractisedAt ?? -1;
    case "state":
      return STATE_ORDER[card?.state ?? "new"];
    case "due":
      return card?.due ?? Number.MAX_SAFE_INTEGER;
    case "retr":
      return card?.retrievability ?? 2;
  }
}

/** "today", "3 days ago", "12 Nov" */
export function ago(t: number, now: number): string {
  const days = Math.floor((now - t) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(t).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

/** Library (§7.2): every snippet, filterable and sortable, with a preview. */
export function LibraryPage() {
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const snippets = useContent((s) => s.snippets);
  const user = useData((s) => s.user);
  const statsById = useStatsById();
  const env = useFilterEnv();
  const cards = useCards();
  const srEvents = useSrEvents();
  const coverage = useListCoverage();
  const cardOf = (id: string) => cards.card(id);
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const setup = useMemo(() => decodeSetup(search), [search]);
  const filters = setup.filters;
  const col = (COLUMNS.find((c) => c.col === search.get("col"))?.col ??
    null) as Col | null;
  // P2-5: the card columns show unless you switched them off (remembered);
  // sorting by one of them shows them anyway
  const cardColumnsOn =
    user.settings[CARD_COLUMNS_KEY] !== false ||
    (col !== null && CARD_COLS.has(col));
  const columns = cardColumnsOn
    ? COLUMNS
    : COLUMNS.filter((c) => !CARD_COLS.has(c.col));
  const toggleCardColumns = () =>
    updateUser((u) => ({
      ...u,
      settings: { ...u.settings, [CARD_COLUMNS_KEY]: !cardColumnsOn },
    }));
  const desc = search.get("dir") === "desc";
  // Phase 2.5: the drill sets view (D4.3)
  const drillView = search.get("view") === "sets";
  // question track (S7): the concepts view
  const conceptView = search.get("view") === "concepts";
  const previewId = search.get("sel");

  const setFilters = (f: PracticeFilters) =>
    setSearch(withSetup(search, { ...setup, filters: f }), { replace: true });
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(search);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setSearch(next, { replace: true });
  };

  const shown = useMemo(() => {
    const list = snippets.filter((s) => matches(s, filters, env));
    if (!col) return list;
    const dir = desc ? -1 : 1;
    return [...list].sort((a, b) => {
      const va = sortValue(a, statsById.get(a.id), col, cards.card(a.id));
      const vb = sortValue(b, statsById.get(b.id), col, cards.card(b.id));
      const c = va < vb ? -1 : va > vb ? 1 : 0;
      return c * dir || a.order - b.order;
    });
  }, [snippets, filters, env, col, desc, statsById, cards]);
  const hiddenCount = useMemo(
    () => snippets.filter((s) => user.hidden.includes(s.id)).length,
    [snippets, user.hidden],
  );
  const preview = snippets.find((s) => s.id === previewId) ?? null;
  const cardFor = snippets.find((s) => s.id === search.get("card")) ?? null;
  const shownIds = new Set(shown.map((s) => s.id));
  const chosen = selected.filter((id) => shownIds.has(id));
  const allChosen = shown.length > 0 && chosen.length === shown.length;
  const activeFilters = Object.keys(filters).length;

  const sortBy = (c: Col) => {
    const next = new URLSearchParams(search);
    if (col === c && !desc) next.set("dir", "desc");
    else if (col === c && desc) {
      next.delete("col");
      next.delete("dir");
    } else {
      next.set("col", c);
      next.delete("dir");
    }
    setSearch(next, { replace: true });
  };
  const practise = (ids: string[]) => {
    const q = `ids=${ids.map(encodeURIComponent).join(",")}&size=all`;
    requestStart(q);
    void navigate(`/?${q}`);
  };
  const now = env.now;

  return (
    <section data-testid="page-library" className="mmt-fade-in py-4">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl text-text">library</h1>
        <p className="text-sub" data-testid="snippet-count">
          {shown.length === snippets.length
            ? `${snippets.length} practice units`
            : `${shown.length} of ${snippets.length} practice units`}
        </p>
        <input
          className="ml-auto w-64 rounded bg-sub-alt px-3 py-1.5 text-sm text-text outline-none placeholder:text-sub focus:ring-1 focus:ring-main"
          placeholder="search titles, prompts, notes, code…"
          data-testid="library-search"
          value={filters.text ?? ""}
          onChange={(e) => {
            const { text: _old, ...rest } = filters;
            void _old;
            setFilters(
              e.target.value ? { ...rest, text: e.target.value } : rest,
            );
          }}
        />
        <button
          type="button"
          data-testid="library-filters-toggle"
          aria-expanded={showFilters}
          className="rounded bg-sub-alt px-3 py-1.5 text-sm text-sub hover:text-text"
          onClick={() => setShowFilters((v) => !v)}
        >
          filters{activeFilters ? ` (${activeFilters})` : ""}
        </button>
        {activeFilters > 0 && (
          <button
            type="button"
            data-testid="library-filters-clear"
            className="text-xs text-sub hover:text-text"
            onClick={() => setFilters({})}
          >
            clear
          </button>
        )}
      </div>

      {showFilters && (
        <div
          className="mb-4 grid gap-6 rounded-lg bg-sub-alt/40 p-4 md:grid-cols-2"
          data-testid="library-filters"
        >
          <FilterSections filters={filters} onChange={setFilters} />
        </div>
      )}

      <div className="mb-2 flex h-8 items-center gap-3 text-xs text-sub">
        {chosen.length > 0 ? (
          <>
            <span data-testid="selection-count">{chosen.length} selected</span>
            <button
              type="button"
              data-testid="practise-selection"
              className="rounded bg-main px-2 py-1 text-bg"
              onClick={() => practise(chosen)}
            >
              practise selection
            </button>
            <button
              type="button"
              className="hover:text-text"
              onClick={() => setSelected([])}
            >
              clear selection
            </button>
          </>
        ) : (
          <span>tick snippets to practise a selection</span>
        )}
        <button
          type="button"
          data-testid="toggle-concepts"
          aria-pressed={conceptView}
          className={`hover:text-text ${conceptView ? "text-main" : ""}`}
          onClick={() => setParam("view", conceptView ? null : "concepts")}
        >
          concepts
        </button>
        <button
          type="button"
          data-testid="toggle-drill-sets"
          aria-pressed={drillView}
          className={`hover:text-text ${drillView ? "text-main" : ""}`}
          onClick={() => setParam("view", drillView ? null : "sets")}
        >
          drill sets
        </button>
        <button
          type="button"
          data-testid="toggle-card-columns"
          aria-pressed={cardColumnsOn}
          className={`hover:text-text ${cardColumnsOn ? "text-main" : ""}`}
          onClick={toggleCardColumns}
        >
          card columns {cardColumnsOn ? "on" : "off"}
        </button>
        {hiddenCount > 0 && filters.hidden === undefined && (
          <button
            type="button"
            data-testid="show-hidden"
            className="ml-auto hover:text-text"
            onClick={() => setFilters({ ...filters, hidden: "any" })}
          >
            {hiddenCount} hidden: show them
          </button>
        )}
      </div>

      {/* P2-7: list coverage (source × practised / not practised) */}
      <div
        className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-sub"
        data-testid="library-coverage"
      >
        <span>list coverage:</span>
        {coverage.map((c) => (
          <span key={c.name} data-list={c.name}>
            {c.title} {c.practised}/{c.total} practised{" "}
            <button
              type="button"
              className="hover:text-text"
              data-action="todo"
              onClick={() =>
                setSearch(new URLSearchParams(coverageQuery(c.name, false)), {
                  replace: true,
                })
              }
            >
              [not yet]
            </button>{" "}
            <button
              type="button"
              className="hover:text-text"
              data-action="done"
              onClick={() =>
                setSearch(new URLSearchParams(coverageQuery(c.name, true)), {
                  replace: true,
                })
              }
            >
              [done]
            </button>
          </span>
        ))}
      </div>

      {conceptView ? (
        <ConceptsView
          onPractise={(q) => {
            requestStart(q);
            void navigate(`/?${q}`);
          }}
        />
      ) : drillView ? (
        <DrillSetsView
          onPractise={(q) => {
            requestStart(q);
            void navigate(`/?${q}`);
          }}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 overflow-x-auto">
            <table className="w-full text-sm" data-testid="library-table">
              <thead>
                <tr className="border-b border-sub-alt text-left text-xs text-sub">
                  <th className="w-6 py-2">
                    <input
                      type="checkbox"
                      aria-label="select all shown"
                      data-testid="select-all"
                      checked={allChosen}
                      onChange={(e) =>
                        setSelected(
                          e.target.checked ? shown.map((s) => s.id) : [],
                        )
                      }
                    />
                  </th>
                  {columns.map((c) => (
                    <th
                      key={c.col}
                      className={`py-2 pr-2 font-normal ${c.numeric ? "text-right" : ""}`}
                      aria-sort={
                        col === c.col
                          ? desc
                            ? "descending"
                            : "ascending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        data-sort={c.col}
                        className="hover:text-text"
                        onClick={() => sortBy(c.col)}
                      >
                        {c.label}
                        {col === c.col ? (desc ? " ↓" : " ↑") : ""}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((s) => {
                  const st = statsById.get(s.id);
                  const card = cardOf(s.id);
                  const marks = [
                    user.stars.includes(s.id) ? "★" : "",
                    user.flags.includes(s.id) ? "⚑" : "",
                  ].join("");
                  return (
                    <tr
                      key={s.id}
                      data-testid={`snippet-${s.id}`}
                      data-row={s.id}
                      aria-selected={previewId === s.id}
                      className={`cursor-pointer border-b border-sub-alt/50 hover:bg-sub-alt/40 ${previewId === s.id ? "bg-sub-alt/60" : ""}`}
                      onClick={() => setParam("sel", s.id)}
                    >
                      <td
                        className="py-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={`select ${s.title}`}
                          data-select={s.id}
                          checked={chosen.includes(s.id)}
                          onChange={(e) =>
                            setSelected((cur) =>
                              e.target.checked
                                ? [...cur, s.id]
                                : cur.filter((x) => x !== s.id),
                            )
                          }
                        />
                      </td>
                      <td className="py-1.5 pr-2 text-text [overflow-wrap:anywhere]">
                        {s.title}
                        {marks && (
                          <span className="ml-2 text-main">{marks}</span>
                        )}
                        {user.hidden.includes(s.id) && (
                          <span className="ml-2 text-xs text-sub">hidden</span>
                        )}
                      </td>
                      <td className="py-1.5 pr-2 text-sub">{s.kind}</td>
                      <td className="py-1.5 pr-2 text-sub">{s.difficulty}</td>
                      <td className="py-1.5 pr-2 text-right font-code text-xs">
                        {!st || st.mastered < 0 ? "–" : st.mastered}
                      </td>
                      <td className="py-1.5 pr-2 text-right font-code text-xs">
                        {st?.attempts ?? 0}
                      </td>
                      <td className="py-1.5 pr-2 text-right font-code text-xs">
                        {st ? fmt.cpm(st.bestCpm) : "–"}
                      </td>
                      <td className="py-1.5 pr-2 text-right font-code text-xs">
                        {st ? fmt.pct(st.bestAccuracy) : "–"}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-xs whitespace-nowrap text-sub">
                        {st ? ago(st.lastPractisedAt, now) : "never"}
                      </td>
                      {cardColumnsOn && (
                        <>
                          <td
                            className="py-1.5 pr-2 text-xs text-sub"
                            data-card-state={card?.state ?? "new"}
                          >
                            {card?.state ?? "new"}
                          </td>
                          <td className="py-1.5 pr-2 text-right text-xs whitespace-nowrap text-sub">
                            {dueLabel(card, now)}
                          </td>
                          <td className="py-1.5 pr-2 text-right font-code text-xs">
                            {card?.retrievability == null
                              ? "–"
                              : `${Math.round(card.retrievability * 100)}%`}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {shown.length === 0 && (
              <p
                className="py-8 text-center text-sub"
                data-testid="library-empty"
              >
                nothing matches these filters.
              </p>
            )}
          </div>

          <aside className="lg:sticky lg:top-4 lg:self-start">
            {preview ? (
              <Preview
                snippet={preview}
                stats={statsById.get(preview.id)}
                marks={{
                  starred: user.stars.includes(preview.id),
                  flagged: user.flags.includes(preview.id),
                  hidden: user.hidden.includes(preview.id),
                }}
                now={now}
                onClose={() => setParam("sel", null)}
                onCard={() => setParam("card", preview.id)}
              />
            ) : (
              <p className="rounded-lg bg-sub-alt/40 p-4 text-sm text-sub">
                click a snippet to preview it.
              </p>
            )}
          </aside>
        </div>
      )}
      {cardFor && (
        <CardDrawer
          snippet={cardFor}
          card={cards.card(cardFor.id)}
          events={srEvents}
          now={now}
          onClose={() => setParam("card", null)}
        />
      )}
    </section>
  );
}

function Preview({
  snippet: s,
  stats: st,
  marks,
  now,
  onClose,
  onCard,
}: {
  snippet: IndexedSnippet;
  stats: SnippetStats | undefined;
  marks: { starred: boolean; flagged: boolean; hidden: boolean };
  now: number;
  onClose: () => void;
  onCard: () => void;
}) {
  const code = s.prefill ? `${s.prefill}\n${s.target}` : s.target;
  const look = useEffectiveAppearance();
  const navigate = useNavigate();
  // P2-2: drag over lines of the code, then "practise selection" (a chunk)
  const select = useLineSelect(true);
  const offset = s.prefill ? s.prefill.split("\n").length : 0;
  const typedLines = s.target.split("\n").length;
  const picked = select.range
    ? {
        first: Math.min(
          typedLines - 1,
          Math.max(0, select.range.first - offset),
        ),
        last: Math.min(typedLines - 1, Math.max(0, select.range.last - offset)),
      }
    : null;
  const [selFor, setSelFor] = useState(s.id);
  if (selFor !== s.id) {
    setSelFor(s.id);
    select.setRange(null);
  }
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void pythonTokenizerReady().then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);
  // coloured with the look's own Monaco rules (Monaco only injects its token
  // CSS once an editor exists, so its colorizer can't be used here)
  const lines = useMemo(() => {
    const theme = monacoTheme(
      getPalette(look.theme) ?? getPalette(DEFAULT_PALETTE)!,
      look.syntax,
    );
    return tokenizePython(code).map((line) =>
      line.map((t) => ({ ...t, style: tokenStyle(theme, t.type) })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ready`: tokens change once the tokenizer exists
  }, [code, look.theme, look.syntax, ready]);
  const chips = [
    ...s.topics,
    ...s.patterns,
    ...s.structures,
    ...s.sources,
    ...s.tags,
  ];
  const btn =
    "rounded bg-sub-alt px-2 py-1 text-xs text-sub hover:text-text aria-pressed:bg-main aria-pressed:text-bg";
  return (
    <div
      className="space-y-3 rounded-lg bg-sub-alt/40 p-4"
      data-testid="library-preview"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg text-text" data-testid="preview-title">
            {s.title}
          </h2>
          <p className="font-code text-[11px] text-sub">
            {s.id} · {s.kind} · {s.difficulty}
            {s.leetcode ? ` · LeetCode ${s.leetcode.id}` : ""}
          </p>
        </div>
        <button
          type="button"
          aria-label="close preview"
          className="text-sub hover:text-text"
          onClick={onClose}
        >
          ✕
        </button>
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {chips.map((c, i) => (
            <span
              key={`${c}-${i}`}
              className="rounded bg-bg px-1.5 py-0.5 text-[11px] text-sub"
            >
              {c}
            </span>
          ))}
        </div>
      )}
      {s.prompt && (
        <p className="text-sm text-text" data-testid="preview-prompt">
          {s.prompt}
        </p>
      )}
      <pre
        className="max-h-72 overflow-auto rounded bg-bg p-3 font-code text-xs leading-5 text-text"
        data-testid="preview-code"
      >
        <code>
          {lines.map((line, i) => (
            <span key={i} className="block min-h-5" {...select.lineProps(i)}>
              {line.map((t, j) => (
                <span key={j} data-token={t.type} style={t.style}>
                  {t.text}
                </span>
              ))}
            </span>
          ))}
        </code>
      </pre>
      {s.complexity && (
        <p className="font-code text-xs text-sub">
          time {s.complexity.time} · space {s.complexity.space}
        </p>
      )}
      {s.notes && (
        <p className="text-xs text-sub" data-testid="preview-notes">
          note: <InlineText text={s.notes} />
        </p>
      )}
      <p className="font-code text-xs text-sub" data-testid="preview-stats">
        {st
          ? `${st.attempts} attempts · best ${fmt.cpm(st.bestCpm)} cpm · best ${fmt.pct(st.bestAccuracy)} · ${st.mastered < 0 ? "nothing mastered" : `fade ${st.mastered} mastered`} · ${ago(st.lastPractisedAt, now)}`
          : "never practised"}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <Link
          to={`/?snippet=${encodeURIComponent(s.id)}`}
          className="rounded bg-main px-3 py-1 text-xs text-bg"
          data-testid="preview-practise"
        >
          practise this
        </Link>
        <button
          type="button"
          className="rounded bg-sub-alt px-2 py-1 text-xs text-sub hover:text-text"
          data-testid="preview-card"
          onClick={onCard}
        >
          card ▸
        </button>
        {picked && (
          <button
            type="button"
            className="rounded bg-main px-3 py-1 text-xs text-bg"
            data-testid="preview-practise-selection"
            onClick={() => {
              const q = chunkQuery(s.id, picked.first, picked.last);
              requestStart(q);
              void navigate(`/?${q}`);
            }}
          >
            practise selection ({picked.first + 1}–{picked.last + 1})
          </button>
        )}
        <button
          type="button"
          className={btn}
          aria-pressed={marks.starred}
          data-testid="preview-star"
          onClick={() => toggleMark("stars", s.id)}
        >
          ★ star
        </button>
        <button
          type="button"
          className={btn}
          aria-pressed={marks.flagged}
          data-testid="preview-flag"
          onClick={() => toggleMark("flags", s.id)}
        >
          ⚑ hard for me
        </button>
        <button
          type="button"
          className={btn}
          aria-pressed={marks.hidden}
          data-testid="preview-hide"
          onClick={() => toggleMark("hidden", s.id)}
        >
          {marks.hidden ? "unhide" : "hide"}
        </button>
        <a
          className={btn}
          data-testid="preview-vscode"
          href={`vscode://file/${s.absPath}:${s.startLine}`}
        >
          open in VS Code
        </a>
      </div>
    </div>
  );
}
