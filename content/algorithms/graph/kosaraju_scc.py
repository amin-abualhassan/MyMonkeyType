# ---
# id: algo.graph.kosaraju-scc
# title: Strongly connected components (Kosaraju, two passes)
# kind: algorithm
# topics: [graph, connectivity]
# patterns: [scc, dfs]
# structures: [adjacency-list, edge-list]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v), return the strongly
#   connected components as lists of nodes, sources of the condensation first. Use
#   one DFS on the graph and one on the reversed graph.
# notes: Pass 1 records nodes by finish time. Pass 2 walks the reversed graph,
#   starting from the latest finisher each time: whatever it reaches that is not yet
#   assigned is exactly one component. Forgetting to reverse the edges merges
#   components.
# related: [algo.graph.tarjan-scc, algo.graph.topo-sort-dfs]
# ---
import random
from collections import defaultdict


# @type-start
def kosaraju_scc(n: int, edges: list[tuple[int, int]]) -> list[list[int]]:
    adj = defaultdict(list)
    radj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        radj[v].append(u)
    seen = [False] * n
    order = []

    def dfs1(u: int) -> None:
        seen[u] = True
        for v in adj[u]:
            if not seen[v]:
                dfs1(v)
        order.append(u)  # @blank

    for u in range(n):
        if not seen[u]:
            dfs1(u)
    assigned = [False] * n

    def dfs2(u: int, comp: list[int]) -> None:
        assigned[u] = True
        comp.append(u)
        for v in radj[u]:
            if not assigned[v]:
                dfs2(v, comp)

    res = []
    for u in reversed(order):  # @blank
        if not assigned[u]:
            comp = []
            dfs2(u, comp)
            res.append(comp)
    return res


# @type-end


# @tests
def normalise(comps):
    return sorted(sorted(c) for c in comps)


def brute_scc(n, edges):
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    reach = []
    for s in range(n):
        seen = {s}
        stack = [s]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        reach.append(seen)
    groups = {frozenset(v for v in reach[u] if u in reach[v]) for u in range(n)}
    return sorted(sorted(g) for g in groups)


def is_topological(comps, edges):
    where = {u: i for i, comp in enumerate(comps) for u in comp}
    return all(where[u] <= where[v] for u, v in edges)


def test_two_cycles_and_a_tail():
    edges = [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (4, 5)]
    comps = kosaraju_scc(6, edges)
    assert normalise(comps) == [[0, 1, 2], [3, 4], [5]]
    assert is_topological(comps, edges)
    assert sorted(comps[0]) == [0, 1, 2]


def test_edge_cases():
    assert kosaraju_scc(0, []) == []
    assert kosaraju_scc(1, []) == [[0]]
    assert kosaraju_scc(1, [(0, 0)]) == [[0]]
    assert normalise(kosaraju_scc(3, [])) == [[0], [1], [2]]
    assert normalise(kosaraju_scc(2, [(0, 1), (1, 0), (0, 1)])) == [[0, 1]]


def test_direction_matters():
    edges = [(0, 1), (1, 2), (2, 1), (3, 2)]
    comps = kosaraju_scc(4, edges)
    assert normalise(comps) == [[0], [1, 2], [3]]
    assert is_topological(comps, edges)


def test_matches_brute_force():
    rng = random.Random(102)
    for _ in range(300):
        n = rng.randint(1, 8)
        edges = [
            (rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(0, 2 * n))
        ]
        comps = kosaraju_scc(n, edges)
        assert normalise(comps) == brute_scc(n, edges)
        assert is_topological(comps, edges)
