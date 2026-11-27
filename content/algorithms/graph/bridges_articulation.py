# ---
# id: algo.graph.bridges-articulation
# title: Bridges and articulation points (one DFS with low-link)
# kind: algorithm
# topics: [graph, connectivity]
# patterns: [bridges, dfs]
# structures: [adjacency-list, edge-list]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and undirected edges (u, v), return the bridges
#   (edges whose removal disconnects their endpoints) and the articulation points
#   (nodes whose removal adds a component), points sorted.
# notes: low[u] is the earliest visit time reachable from u's subtree with one back
#   edge. Child v makes (u, v) a bridge when low[v] > tin[u], and u a cut point when
#   low[v] >= tin[u] (non-root) or u is a root with 2+ children. Skip the parent by
#   edge index, not by node, so parallel edges count.
# related: [algo.graph.tarjan-scc, algo.graph.dfs-recursive]
# ---
import random
from collections import defaultdict


# @type-start
def bridges_and_points(
    n: int, edges: list[tuple[int, int]]
) -> tuple[list[tuple[int, int]], list[int]]:
    adj = defaultdict(list)
    for i, (u, v) in enumerate(edges):
        adj[u].append((v, i))
        adj[v].append((u, i))
    tin = [-1] * n
    low = [0] * n
    bridges = []
    points = set()
    timer = 0

    def dfs(u: int, parent_edge: int) -> None:
        nonlocal timer
        tin[u] = low[u] = timer
        timer += 1
        children = 0
        for v, i in adj[u]:
            if i == parent_edge:
                continue
            if tin[v] != -1:
                low[u] = min(low[u], tin[v])
                continue
            dfs(v, i)
            low[u] = min(low[u], low[v])
            children += 1
            if low[v] > tin[u]:  # @blank
                bridges.append((u, v))
            if parent_edge != -1 and low[v] >= tin[u]:  # @blank
                points.add(u)
        if parent_edge == -1 and children > 1:
            points.add(u)

    for u in range(n):
        if tin[u] == -1:
            dfs(u, -1)
    return bridges, sorted(points)


# @type-end


# @tests
def components(n, edges, removed_node=-1):
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for u, v in edges:
        if removed_node not in (u, v):
            parent[find(u)] = find(v)
    return len({find(x) for x in range(n) if x != removed_node})


def brute_bridges_and_points(n, edges):
    base = components(n, edges)
    bridges = [
        tuple(sorted(e))
        for i, e in enumerate(edges)
        if components(n, edges[:i] + edges[i + 1 :]) > base
    ]
    points = [u for u in range(n) if components(n, edges, u) > base]
    return sorted(bridges), points


def run(n, edges):
    bridges, points = bridges_and_points(n, edges)
    return sorted(tuple(sorted(e)) for e in bridges), points


def test_two_triangles_joined_by_a_bridge():
    edges = [(0, 1), (1, 2), (2, 0), (2, 3), (3, 4), (4, 5), (5, 3)]
    assert run(6, edges) == ([(2, 3)], [2, 3])


def test_path_and_star():
    assert run(4, [(0, 1), (1, 2), (2, 3)]) == ([(0, 1), (1, 2), (2, 3)], [1, 2])
    assert run(4, [(0, 1), (0, 2), (0, 3)]) == ([(0, 1), (0, 2), (0, 3)], [0])


def test_edge_cases():
    assert run(0, []) == ([], [])
    assert run(1, []) == ([], [])
    assert run(1, [(0, 0)]) == ([], [])
    assert run(2, [(0, 1), (0, 1)]) == ([], [])
    assert run(5, [(0, 1), (3, 4)]) == ([(0, 1), (3, 4)], [])


def test_matches_brute_force():
    rng = random.Random(103)
    for _ in range(300):
        n = rng.randint(1, 8)
        edges = [
            (rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(0, 2 * n))
        ]
        assert run(n, edges) == brute_bridges_and_points(n, edges)
