# ---
# id: algo.graph.bellman-ford
# title: Bellman-Ford (with negative-cycle check)
# kind: algorithm
# topics: [graph, shortest-path, cycle]
# patterns: [relaxation, shortest-path]
# structures: [edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V * E)", space: "O(V)"}
# prompt: Given n nodes 0..n-1 and weighted directed edges (u, v, w) where w may be
#   negative, return the shortest distance from src to every node (inf if
#   unreachable), or None if a negative cycle is reachable from src.
# notes: n - 1 rounds of relaxing every edge are enough for any simple path; if a
#   further round still improves something, a negative cycle is reachable.
# related: [algo.graph.dijkstra, algo.graph.floyd-warshall]
# ---


# @type-start
def bellman_ford(n: int, edges: list[tuple[int, int, int]], src: int) -> list | None:
    dist = [float("inf")] * n
    dist[src] = 0
    for _ in range(n - 1):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    for u, v, w in edges:
        if dist[u] + w < dist[v]:
            return None
    return dist


# @type-end


# @tests
def test_negative_edges():
    edges = [(0, 1, 4), (0, 2, 5), (1, 3, 3), (2, 1, -3), (3, 4, 2)]
    assert bellman_ford(5, edges, 0) == [0, 2, 5, 5, 7]


def test_unreachable_and_single():
    inf = float("inf")
    assert bellman_ford(3, [(0, 1, -2)], 0) == [0, -2, inf]
    assert bellman_ford(1, [], 0) == [0]


def test_edges_in_the_worst_order_need_all_rounds():
    edges = [(3, 4, 1), (2, 3, 1), (1, 2, 1), (0, 1, 1)]
    assert bellman_ford(5, edges, 0) == [0, 1, 2, 3, 4]


def test_negative_cycle():
    edges = [(0, 1, 1), (1, 2, -1), (2, 1, -1), (2, 3, 1)]
    assert bellman_ford(4, edges, 0) is None


def test_negative_cycle_not_reachable():
    inf = float("inf")
    edges = [(0, 1, 2), (2, 3, -5), (3, 2, 1)]
    assert bellman_ford(4, edges, 0) == [0, 2, inf, inf]
