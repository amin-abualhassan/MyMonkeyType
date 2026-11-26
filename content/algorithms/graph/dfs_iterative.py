# ---
# id: algo.graph.dfs-iterative
# title: DFS (iterative, explicit stack)
# kind: algorithm
# topics: [graph, stack]
# patterns: [dfs]
# structures: [stack, adjacency-list, set, edge-list]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and undirected edges (u, v), return the nodes
#   reachable from src in depth-first order, using a stack instead of recursion.
# notes: Mark a node when you pop it (skip it if already seen) and push neighbours
#   in reverse; that gives the same order as the recursive DFS and never hits the
#   recursion limit.
# related: [algo.graph.dfs-recursive]
# ---
from collections import defaultdict


# @type-start
def dfs_iterative(n: int, edges: list[tuple[int, int]], src: int) -> list[int]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = set()
    res = []
    stack = [src]
    while stack:
        u = stack.pop()
        if u in seen:
            continue
        seen.add(u)
        res.append(u)
        for v in reversed(adj[u]):
            if v not in seen:
                stack.append(v)
    return res


# @type-end


# @tests
def recursive_reference(n, edges, src):
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen, res = set(), []

    def go(u):
        seen.add(u)
        res.append(u)
        for v in adj[u]:
            if v not in seen:
                go(v)

    go(src)
    return res


def test_dfs_order():
    edges = [(0, 1), (0, 2), (1, 3), (2, 3), (3, 4)]
    assert dfs_iterative(5, edges, 0) == [0, 1, 3, 2, 4]
    assert dfs_iterative(5, edges, 4) == [4, 3, 1, 0, 2]


def test_disconnected_and_single():
    assert dfs_iterative(5, [(0, 1), (2, 3)], 2) == [2, 3]
    assert dfs_iterative(1, [], 0) == [0]


def test_matches_recursive_order():
    edges = [(0, 1), (1, 2), (2, 0), (1, 1), (2, 5), (0, 4), (4, 5), (5, 3)]
    assert dfs_iterative(6, edges, 0) == recursive_reference(6, edges, 0)
    assert dfs_iterative(6, edges, 3) == recursive_reference(6, edges, 3)


def test_deep_path_no_recursion_limit():
    n = 5000
    edges = [(i, i + 1) for i in range(n - 1)]
    assert dfs_iterative(n, edges, 0) == list(range(n))
