# ---
# id: algo.graph.cycle-directed
# title: Cycle detection in a directed graph (DFS colours)
# kind: algorithm
# topics: [graph, cycle, recursion]
# patterns: [dfs]
# structures: [adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v), return True if the graph
#   contains a directed cycle.
# notes: A plain seen set is not enough in a directed graph (a diamond would look
#   like a cycle). Colour 1 means on the current path, 2 means finished; only an
#   edge into colour 1 closes a cycle.
# related: [algo.graph.topo-sort-dfs]
# ---
from collections import defaultdict


# @type-start
def has_cycle(n: int, edges: list[tuple[int, int]]) -> bool:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    color = [0] * n

    def dfs(u: int) -> bool:
        color[u] = 1
        for v in adj[u]:
            if color[v] == 1:
                return True
            if color[v] == 0 and dfs(v):
                return True
        color[u] = 2
        return False

    for u in range(n):
        if color[u] == 0 and dfs(u):
            return True
    return False


# @type-end


# @tests
def test_cycles():
    assert has_cycle(3, [(0, 1), (1, 2), (2, 0)])
    assert has_cycle(1, [(0, 0)])
    assert has_cycle(5, [(0, 1), (3, 4), (4, 2), (2, 3)])


def test_acyclic():
    assert not has_cycle(4, [(0, 1), (0, 2), (1, 3), (2, 3)])
    assert not has_cycle(3, [])
    assert not has_cycle(2, [(0, 1), (0, 1)])


def test_direction_matters():
    assert not has_cycle(3, [(0, 1), (0, 2), (1, 2)])
    assert has_cycle(2, [(0, 1), (1, 0)])
