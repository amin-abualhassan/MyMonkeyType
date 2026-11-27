/**
 * Stats → list coverage (docs/PLAN_PHASE2.md P2-7): per problem list, the
 * share you have practised and mastered, with links to the library filtered
 * to the list's unpractised problems.
 */
import { useMemo } from "react";
import { Link } from "react-router";
import { useContent } from "../../content/store.ts";
import { listCoverage, type ListCoverage } from "../../practice/coverage.ts";
import { useStatsById } from "../practice/selection.ts";
import { ROUTES } from "../routes.ts";

const pct = (n: number, d: number) =>
  d === 0 ? "0%" : `${Math.round((n / d) * 100)}%`;

/** Library link: the list's problems you have (or haven't) practised. */
export function coverageQuery(list: string, practised: boolean): string {
  return new URLSearchParams({
    src: list,
    practised: practised ? "practised" : "never",
  }).toString();
}

export function useListCoverage(): ListCoverage[] {
  const lists = useContent((s) => s.lists);
  const snippets = useContent((s) => s.snippets);
  const stats = useStatsById();
  return useMemo(
    () => listCoverage(lists ?? [], snippets, stats),
    [lists, snippets, stats],
  );
}

export function ListCoveragePanel() {
  const cov = useListCoverage();
  if (cov.length === 0) return null;
  return (
    <section
      className="rounded-lg bg-sub-alt/40 p-4"
      data-testid="stats-coverage"
    >
      <h2 className="mb-3 text-sm text-text">list coverage</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-sub">
            <th className="py-1 font-normal">list</th>
            <th className="py-1 text-right font-normal">in library</th>
            <th className="py-1 text-right font-normal">practised</th>
            <th className="py-1 text-right font-normal">mastered (fade 2)</th>
            <th className="w-48 py-1 font-normal" />
          </tr>
        </thead>
        <tbody>
          {cov.map((c) => (
            <tr key={c.name} data-list={c.name} className="text-text">
              <td className="py-1">{c.title}</td>
              <td className="py-1 text-right font-code text-xs text-sub">
                {c.inLibrary}/{c.total}
              </td>
              <td
                className="py-1 text-right font-code text-xs"
                data-practised={c.practised}
              >
                {c.practised}/{c.total} · {pct(c.practised, c.total)}
              </td>
              <td
                className="py-1 text-right font-code text-xs"
                data-mastered={c.mastered}
              >
                {c.mastered}/{c.total} · {pct(c.mastered, c.total)}
              </td>
              <td className="py-1 pl-4">
                <div
                  className="h-1.5 w-full overflow-hidden rounded bg-sub-alt"
                  aria-hidden
                >
                  <div
                    className="h-full bg-main"
                    style={{ width: pct(c.practised, c.total) }}
                  />
                </div>
              </td>
              <td className="py-1 pl-3 text-xs whitespace-nowrap">
                <Link
                  className="text-sub hover:text-text"
                  data-testid={`coverage-todo-${c.name}`}
                  to={`${ROUTES.library}?${coverageQuery(c.name, false)}`}
                >
                  not practised ▸
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
