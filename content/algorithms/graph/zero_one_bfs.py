# ---
# id: algo.graph.zero-one-bfs
# title: 0-1 BFS (deque, weights 0 or 1)
# kind: algorithm
# topics: [graph, shortest-path]
# patterns: [zero-one-bfs, bfs, shortest-path]
# structures: [deque, adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v, w) with w equal to 0 or 1,
#   return the shortest distance from src to every node (inf if unreachable) in
#   linear time, without a heap.
# notes: A deque replaces Dijkstra's heap. After relaxing an edge, push the node to
#   the front when the edge weighs 0 and to the back when it weighs 1, so the deque
#   always holds at most two distinct distances in order.
# related: [algo.graph.dijkstra, algo.graph.bfs]
# ---
import random
from collections import defaultdict, deque


# @type-start
def zero_one_bfs(n: int, edges: list[tuple[int, int, int]], src: int) -> list[float]:
    adj = defaultdict(list)
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [float("inf")] * n
    dist[src] = 0
    q = deque([src])
    while q:
        u = q.popleft()
        for v, w in adj[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                if w == 0:
                    q.appendleft(v)  # @blank
                else:
                    q.append(v)  # @blank
    return dist


# @type-end


# @tests
def brute_dist(n, edges, src):
    dist = [float("inf")] * n
    dist[src] = 0
    for _ in range(n):
        for u, v, w in edges:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist


def test_zero_edges_win():
    edges = [(0, 1, 1), (0, 2, 0), (2, 3, 0), (3, 1, 0), (1, 4, 1)]
    assert zero_one_bfs(5, edges, 0) == [0, 0, 0, 0, 1]


def test_edge_cases():
    inf = float("inf")
    assert zero_one_bfs(1, [], 0) == [0]
    assert zero_one_bfs(3, [(0, 1, 1)], 0) == [0, 1, inf]
    assert zero_one_bfs(2, [(0, 0, 0), (0, 0, 1), (0, 1, 1)], 0) == [0, 1]
    assert zero_one_bfs(2, [(1, 0, 0)], 0) == [0, inf]


def test_all_ones_is_plain_bfs():
    edges = [(0, 1, 1), (1, 2, 1), (0, 3, 1), (3, 2, 1), (2, 4, 1)]
    assert zero_one_bfs(5, edges, 0) == [0, 1, 2, 1, 3]
    assert zero_one_bfs(5, edges, 2) == [float("inf")] * 2 + [0, float("inf"), 1]


def test_matches_brute_force():
    rng = random.Random(105)
    for _ in range(300):
        n = rng.randint(1, 8)
        edges = [
            (rng.randrange(n), rng.randrange(n), rng.randint(0, 1))
            for _ in range(rng.randint(0, 3 * n))
        ]
        src = rng.randrange(n)
        assert zero_one_bfs(n, edges, src) == brute_dist(n, edges, src)
