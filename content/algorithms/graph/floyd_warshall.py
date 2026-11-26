# ---
# id: algo.graph.floyd-warshall
# title: Floyd-Warshall (all-pairs shortest paths)
# kind: algorithm
# topics: [graph, shortest-path, dp]
# patterns: [relaxation, shortest-path]
# structures: [adjacency-matrix, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V^3)", space: "O(V^2)"}
# prompt: Given n nodes 0..n-1 and weighted directed edges (u, v, w), return an
#   n x n matrix of shortest distances between every pair (inf if unreachable).
# notes: The intermediate node k must be the outermost loop. Keep the cheapest of
#   parallel edges; a negative dist[i][i] afterwards means a negative cycle.
# related: [algo.graph.bellman-ford, algo.graph.dijkstra]
# ---


# @type-start
def floyd_warshall(n: int, edges: list[tuple[int, int, int]]) -> list[list[float]]:
    dist = [[float("inf")] * n for _ in range(n)]
    for i in range(n):
        dist[i][i] = 0
    for u, v, w in edges:
        dist[u][v] = min(dist[u][v], w)
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if dist[i][k] + dist[k][j] < dist[i][j]:
                    dist[i][j] = dist[i][k] + dist[k][j]
    return dist


# @type-end


# @tests
INF = float("inf")


def test_all_pairs():
    edges = [(0, 1, 3), (1, 2, 1), (0, 2, 7), (2, 0, 2)]
    assert floyd_warshall(3, edges) == [[0, 3, 4], [3, 0, 1], [2, 5, 0]]


def test_parallel_edges_and_unreachable():
    edges = [(0, 1, 9), (0, 1, 4)]
    assert floyd_warshall(3, edges) == [[0, 4, INF], [INF, 0, INF], [INF, INF, 0]]
    assert floyd_warshall(1, []) == [[0]]


def test_negative_edges_and_cycle():
    edges = [(0, 1, 2), (1, 2, -3), (0, 2, 1)]
    assert floyd_warshall(3, edges)[0] == [0, 2, -1]
    dist = floyd_warshall(2, [(0, 1, 1), (1, 0, -2)])
    assert dist[0][0] < 0
