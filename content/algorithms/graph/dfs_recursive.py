# ---
# id: algo.graph.dfs-recursive
# title: DFS (recursive)
# kind: algorithm
# topics: [graph, recursion]
# patterns: [dfs, recursion]
# structures: [adjacency-list, set, edge-list]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and undirected edges (u, v), return the nodes
#   reachable from src in depth-first visiting order.
# notes: Mark a node as seen as soon as you enter it, before looping over its
#   neighbours. Python's recursion limit (about 1000) can bite on long paths.
# related: [algo.graph.dfs-iterative]
# ---
from collections import defaultdict


# @type-start
def dfs_recursive(n: int, edges: list[tuple[int, int]], src: int) -> list[int]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = set()
    res = []

    def dfs(u: int) -> None:
        seen.add(u)
        res.append(u)
        for v in adj[u]:
            if v not in seen:
                dfs(v)

    dfs(src)
    return res


# @type-end


# @tests
def test_dfs_order():
    edges = [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)]
    assert dfs_recursive(5, edges, 0) == [0, 1, 3, 2, 4]
    assert dfs_recursive(5, edges, 4) == [4, 3, 1, 0, 2]


def test_disconnected_and_single():
    assert dfs_recursive(5, [(0, 1), (2, 3)], 2) == [2, 3]
    assert dfs_recursive(1, [], 0) == [0]


def test_cycle_and_self_loop():
    edges = [(0, 1), (1, 2), (2, 0), (1, 1)]
    assert dfs_recursive(3, edges, 0) == [0, 1, 2]
