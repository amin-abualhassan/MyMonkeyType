# ---
# id: algo.graph.topo-sort-kahn
# title: Topological sort (Kahn's algorithm, BFS on in-degrees)
# kind: algorithm
# topics: [graph, topological-order, cycle]
# patterns: [topo-sort, bfs]
# structures: [deque, adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v) meaning u must come before
#   v, return an order of all nodes that respects every edge, or [] if there is a
#   cycle.
# notes: Start with every node of in-degree 0; when popping a node, decrement its
#   neighbours and enqueue the ones that drop to 0. Fewer than n nodes out means a
#   cycle.
# related: [algo.graph.topo-sort-dfs]
# ---
from collections import defaultdict, deque


# @type-start
def topo_sort_kahn(n: int, edges: list[tuple[int, int]]) -> list[int]:
    adj = defaultdict(list)
    indeg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        indeg[v] += 1
    q = deque([u for u in range(n) if indeg[u] == 0])
    res = []
    while q:
        u = q.popleft()
        res.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if indeg[v] == 0:
                q.append(v)
    return res if len(res) == n else []


# @type-end


# @tests
def is_topo_order(n, edges, order):
    pos = {u: i for i, u in enumerate(order)}
    return len(order) == n and all(pos[u] < pos[v] for u, v in edges)


def test_dag():
    edges = [(5, 2), (5, 0), (4, 0), (4, 1), (2, 3), (3, 1)]
    order = topo_sort_kahn(6, edges)
    assert is_topo_order(6, edges, order)
    assert order == [4, 5, 2, 0, 3, 1]


def test_disconnected_and_no_edges():
    assert topo_sort_kahn(3, []) == [0, 1, 2]
    edges = [(1, 0), (3, 2)]
    assert is_topo_order(4, edges, topo_sort_kahn(4, edges))


def test_cycle():
    assert topo_sort_kahn(3, [(0, 1), (1, 2), (2, 0)]) == []
    assert topo_sort_kahn(4, [(0, 1), (1, 2), (2, 1), (2, 3)]) == []
    assert topo_sort_kahn(1, [(0, 0)]) == []


def test_parallel_edges():
    edges = [(0, 1), (0, 1), (1, 2)]
    assert topo_sort_kahn(3, edges) == [0, 1, 2]
