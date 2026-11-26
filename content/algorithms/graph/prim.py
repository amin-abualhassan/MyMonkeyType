# ---
# id: algo.graph.prim
# title: Prim's minimum spanning tree (heap)
# kind: algorithm
# topics: [graph, mst, greedy]
# patterns: [greedy]
# structures: [heap, adjacency-list, set, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(E log E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and weighted undirected edges (u, v, w), return the
#   total weight of a minimum spanning tree, or -1 if the graph is not connected.
# notes: Grow one tree from node 0, always taking the cheapest edge out of it. Skip
#   popped nodes already in the tree; the cost is added when a node is popped, not
#   when it is pushed.
# related: [algo.graph.kruskal, algo.graph.dijkstra]
# ---
import heapq
from collections import defaultdict


# @type-start
def prim(n: int, edges: list[tuple[int, int, int]]) -> int:
    adj = defaultdict(list)
    for u, v, w in edges:
        adj[u].append((v, w))
        adj[v].append((u, w))
    seen = set()
    heap = [(0, 0)]
    res = 0
    while heap and len(seen) < n:
        cost, u = heapq.heappop(heap)
        if u in seen:
            continue
        seen.add(u)
        res += cost
        for v, w in adj[u]:
            if v not in seen:
                heapq.heappush(heap, (w, v))
    return res if len(seen) == n else -1


# @type-end


# @tests
def test_mst():
    edges = [(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (3, 4, 3)]
    assert prim(5, edges) == 11
    assert prim(3, [(0, 1, 1), (1, 2, 1), (0, 2, 1)]) == 2


def test_single_node_and_disconnected():
    assert prim(1, []) == 0
    assert prim(4, [(0, 1, 1), (2, 3, 1)]) == -1
    assert prim(2, []) == -1


def test_parallel_edges_and_self_loops():
    edges = [(0, 1, 7), (0, 1, 3), (1, 1, 0), (1, 2, 4)]
    assert prim(3, edges) == 7
