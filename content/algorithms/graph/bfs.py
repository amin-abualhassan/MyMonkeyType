# ---
# id: algo.graph.bfs
# title: BFS shortest hops (unweighted graph)
# kind: algorithm
# topics: [graph, shortest-path]
# patterns: [bfs]
# structures: [deque, adjacency-list, edge-list]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and undirected edges (u, v), return the fewest
#   edges from src to every node (-1 if unreachable).
# notes: Set a node's distance when you enqueue it, not when you pop it; the dist
#   array doubles as the visited set, so no node enters the queue twice.
# related: [algo.graph.dijkstra]
# ---
from collections import defaultdict, deque


# @type-start
def bfs(n: int, edges: list[tuple[int, int]], src: int) -> list[int]:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    dist = [-1] * n
    dist[src] = 0
    q = deque([src])
    while q:
        u = q.popleft()
        for v in adj[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                q.append(v)
    return dist


# @type-end


# @tests
def test_bfs_hops():
    edges = [(0, 1), (1, 2), (2, 3), (0, 3), (3, 4)]
    assert bfs(5, edges, 0) == [0, 1, 2, 1, 2]
    assert bfs(5, edges, 4) == [2, 3, 2, 1, 0]


def test_disconnected_and_single():
    assert bfs(4, [(0, 1)], 0) == [0, 1, -1, -1]
    assert bfs(1, [], 0) == [0]


def test_cycles_and_parallel_edges():
    edges = [(0, 1), (1, 2), (2, 0), (0, 1), (2, 2)]
    assert bfs(3, edges, 1) == [1, 0, 1]
