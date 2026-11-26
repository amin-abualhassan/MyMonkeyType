# ---
# id: algo.graph.topo-sort-dfs
# title: Topological sort (DFS postorder, cycle aware)
# kind: algorithm
# topics: [graph, topological-order, cycle, recursion]
# patterns: [topo-sort, dfs]
# structures: [adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v) meaning u must come before
#   v, return an order of all nodes that respects every edge, or [] if there is a
#   cycle. Use DFS.
# notes: Colours 0 = unvisited, 1 = on the current path, 2 = done. Reaching a node
#   coloured 1 is a back edge (cycle). Append a node when it is done, then reverse.
# related: [algo.graph.topo-sort-kahn, algo.graph.cycle-directed]
# ---
from collections import defaultdict


# @type-start
def topo_sort_dfs(n: int, edges: list[tuple[int, int]]) -> list[int]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
    color = [0] * n
    res = []

    def dfs(u: int) -> bool:
        color[u] = 1
        for v in adj[u]:
            if color[v] == 1:
                return True
            if color[v] == 0 and dfs(v):
                return True
        color[u] = 2
        res.append(u)
        return False

    for u in range(n):
        if color[u] == 0 and dfs(u):
            return []
    return res[::-1]


# @type-end


# @tests
def is_topo_order(n, edges, order):
    pos = {u: i for i, u in enumerate(order)}
    return len(order) == n and all(pos[u] < pos[v] for u, v in edges)


def test_dag():
    edges = [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]
    order = topo_sort_dfs(6, edges)
    assert is_topo_order(6, edges, order)
    assert order == [5, 4, 2, 3, 1, 0]


def test_disconnected_and_no_edges():
    assert topo_sort_dfs(3, []) == [2, 1, 0]
    edges = [(1, 0), (3, 2)]
    assert is_topo_order(4, edges, topo_sort_dfs(4, edges))


def test_cycle():
    assert topo_sort_dfs(3, [(0, 1), (1, 2), (2, 0)]) == []
    assert topo_sort_dfs(4, [(3, 1), (1, 2), (2, 1), (0, 3)]) == []
    assert topo_sort_dfs(1, [(0, 0)]) == []


def test_diamond_is_not_a_cycle():
    edges = [(0, 1), (0, 2), (1, 3), (2, 3)]
    order = topo_sort_dfs(4, edges)
    assert is_topo_order(4, edges, order)
