# ---
# id: algo.graph.topo-sort-cycle
# title: Topological sort that reports a cycle (DFS colours + parents)
# kind: algorithm
# topics: [graph, topological-order, cycle]
# patterns: [topo-sort, dfs]
# structures: [adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v), return (True, order) with
#   an order that puts u before v for every edge, or (False, cycle) with nodes
#   c0, c1, ..., ck where each ci -> ci+1 is an edge and ck -> c0 closes the loop.
# notes: Colour 1 means on the current DFS path. An edge u -> v into colour 1 is a
#   back edge: the cycle is v, ..., u, rebuilt by following parent from u up to v.
#   Otherwise append each node when it finishes and reverse at the end.
# related: [algo.graph.topo-sort-dfs, algo.graph.cycle-directed]
# ---
import random
from collections import defaultdict


# @type-start
def topo_sort_or_cycle(n: int, edges: list[tuple[int, int]]) -> tuple[bool, list[int]]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    color = [0] * n
    parent = [-1] * n
    order = []

    def dfs(u: int) -> list[int]:
        color[u] = 1
        for v in adj[u]:
            if color[v] == 1:
                cycle = [u]
                while cycle[-1] != v:
                    cycle.append(parent[cycle[-1]])  # @blank
                return cycle[::-1]
            if color[v] == 0:
                parent[v] = u
                cycle = dfs(v)
                if cycle:
                    return cycle
        color[u] = 2
        order.append(u)
        return []

    for u in range(n):
        if color[u] == 0:
            cycle = dfs(u)
            if cycle:
                return False, cycle
    return True, order[::-1]


# @type-end


# @tests
def brute_has_cycle(n, edges):
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    for u, v in edges:
        seen = {v}
        stack = [v]
        while stack:
            x = stack.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    stack.append(y)
        if u in seen:
            return True
    return False


def is_order(n, edges, order):
    pos = {u: i for i, u in enumerate(order)}
    return sorted(order) == list(range(n)) and all(pos[u] < pos[v] for u, v in edges)


def is_cycle(edges, cycle):
    edge_set = set(edges)
    k = len(cycle)
    steps = all((cycle[i], cycle[(i + 1) % k]) in edge_set for i in range(k))
    return k > 0 and len(set(cycle)) == k and steps


def test_dag_gives_order():
    edges = [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]
    ok, order = topo_sort_or_cycle(6, edges)
    assert ok
    assert is_order(6, edges, order)


def test_cycle_is_reported():
    edges = [(0, 1), (1, 2), (2, 3), (3, 1), (3, 4)]
    ok, cycle = topo_sort_or_cycle(5, edges)
    assert not ok
    assert sorted(cycle) == [1, 2, 3]
    assert is_cycle(edges, cycle)


def test_edge_cases():
    assert topo_sort_or_cycle(0, []) == (True, [])
    assert topo_sort_or_cycle(1, []) == (True, [0])
    assert topo_sort_or_cycle(1, [(0, 0)]) == (False, [0])
    assert topo_sort_or_cycle(2, [(0, 1), (1, 0)]) == (False, [0, 1])
    assert topo_sort_or_cycle(2, [(1, 0), (1, 0)]) == (True, [1, 0])


def test_matches_brute_force():
    rng = random.Random(107)
    for _ in range(300):
        n = rng.randint(1, 8)
        edges = [
            (rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(0, 2 * n))
        ]
        ok, res = topo_sort_or_cycle(n, edges)
        assert ok == (not brute_has_cycle(n, edges))
        if ok:
            assert is_order(n, edges, res)
        else:
            assert is_cycle(edges, res)
