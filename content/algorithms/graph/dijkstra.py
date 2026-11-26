# ---
# id: algo.graph.dijkstra
# title: Dijkstra's shortest paths (heap)
# kind: algorithm
# topics: [graph, shortest-path]
# patterns: [greedy]
# structures: [heap, adjacency-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O((V + E) log V)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and weighted directed edges (u, v, w), return the
#   shortest distance from src to every node (inf if unreachable).
# notes: Skip stale heap entries with `if d > dist[u]: continue`.
# ---
import heapq
from collections import defaultdict


# @type-start
def dijkstra(n: int, edges: list[tuple[int, int, int]], src: int) -> list[float]:
    adj = defaultdict(list)
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [float("inf")] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            if d + w < dist[v]:
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist


# @type-end


# @tests
def test_dijkstra():
    edges = [(0, 1, 4), (0, 2, 1), (2, 1, 2), (1, 3, 1)]
    assert dijkstra(4, edges, 0) == [0, 3, 1, 4]
    assert dijkstra(2, [], 0) == [0, float("inf")]
    assert dijkstra(1, [], 0) == [0]


def test_parallel_edges_and_cycles():
    edges = [(0, 1, 5), (0, 1, 2), (1, 0, 1), (1, 2, 3)]
    assert dijkstra(3, edges, 0) == [0, 2, 5]
