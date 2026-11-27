# ---
# id: algo.graph.tarjan-scc
# title: Strongly connected components (Tarjan, one DFS with low-link)
# kind: algorithm
# topics: [graph, connectivity, cycle]
# patterns: [scc, dfs]
# structures: [adjacency-list, stack, edge-list]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v), split the nodes into
#   strongly connected components (every node of a group reaches every other one).
#   Return the components as lists, sinks of the condensation first.
# notes: ids[u] is the visit time, low[u] the smallest visit time reachable through
#   u's subtree plus one back edge to a node still on the stack. Take low[v] from a
#   tree child but ids[v] from an on-stack node; when low[u] == ids[u], u is a root
#   and the stack down to u is one component. Deep graphs need sys.setrecursionlimit.
# related: [algo.graph.kosaraju-scc, algo.graph.bridges-articulation]
# ---
import random
from collections import defaultdict


# @type-start
def tarjan_scc(n: int, edges: list[tuple[int, int]]) -> list[list[int]]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    ids = [-1] * n
    low = [0] * n
    on_stack = [False] * n
    stack = []
    res = []
    timer = 0

    def dfs(u: int) -> None:
        nonlocal timer
        ids[u] = low[u] = timer
        timer += 1
        stack.append(u)
        on_stack[u] = True
        for v in adj[u]:
            if ids[v] == -1:
                dfs(v)
                low[u] = min(low[u], low[v])  # @blank
            elif on_stack[v]:
                low[u] = min(low[u], ids[v])  # @blank
        if low[u] == ids[u]:
            comp = []
            while True:
                v = stack.pop()
                on_stack[v] = False
                comp.append(v)
                if v == u:
                    break
            res.append(comp)

    for u in range(n):
        if ids[u] == -1:
            dfs(u)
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


def is_reverse_topological(comps, edges):
    where = {u: i for i, comp in enumerate(comps) for u in comp}
    return all(where[u] >= where[v] for u, v in edges)


def test_two_cycles_and_a_tail():
    edges = [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 3), (4, 5)]
    comps = tarjan_scc(6, edges)
    assert normalise(comps) == [[0, 1, 2], [3, 4], [5]]
    assert is_reverse_topological(comps, edges)
    assert comps[0] == [5]


def test_edge_cases():
    assert tarjan_scc(0, []) == []
    assert tarjan_scc(1, []) == [[0]]
    assert tarjan_scc(1, [(0, 0)]) == [[0]]
    assert normalise(tarjan_scc(3, [])) == [[0], [1], [2]]
    assert normalise(tarjan_scc(2, [(0, 1), (0, 1)])) == [[0], [1]]


def test_dag_is_all_singletons():
    edges = [(0, 1), (0, 2), (1, 3), (2, 3)]
    comps = tarjan_scc(4, edges)
    assert normalise(comps) == [[0], [1], [2], [3]]
    assert is_reverse_topological(comps, edges)


def test_matches_brute_force():
    rng = random.Random(101)
    for _ in range(300):
        n = rng.randint(1, 8)
        edges = [
            (rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(0, 2 * n))
        ]
        comps = tarjan_scc(n, edges)
        assert normalise(comps) == brute_scc(n, edges)
        assert is_reverse_topological(comps, edges)
