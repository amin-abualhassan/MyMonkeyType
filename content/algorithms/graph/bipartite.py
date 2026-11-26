# ---
# id: algo.graph.bipartite
# title: Bipartite check (BFS 2-colouring)
# kind: algorithm
# topics: [graph, cycle]
# patterns: [bfs]
# structures: [deque, adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and undirected edges (u, v), return True if the
#   nodes can be split into two groups so that every edge joins the two groups.
# notes: Start a BFS from every uncoloured node (the graph may be disconnected) and
#   give each neighbour the opposite colour; a neighbour with the same colour
#   means an odd cycle.
# related: [algo.graph.bfs]
# ---
from collections import defaultdict, deque


# @type-start
def is_bipartite(n: int, edges: list[tuple[int, int]]) -> bool:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    color = [-1] * n
    for s in range(n):
        if color[s] != -1:
            continue
        color[s] = 0
        q = deque([s])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if color[v] == -1:
                    color[v] = 1 - color[u]
                    q.append(v)
                elif color[v] == color[u]:
                    return False
    return True


# @type-end


# @tests
def test_bipartite():
    assert is_bipartite(4, [(0, 1), (1, 2), (2, 3), (3, 0)])
    assert is_bipartite(3, [])
    assert is_bipartite(1, [])


def test_odd_cycle():
    assert not is_bipartite(3, [(0, 1), (1, 2), (2, 0)])
    assert not is_bipartite(5, [(0, 1), (1, 2), (2, 3), (3, 4), (4, 0)])
    assert not is_bipartite(1, [(0, 0)])


def test_disconnected_component_breaks_it():
    edges = [(0, 1), (2, 3), (3, 4), (4, 2)]
    assert not is_bipartite(5, edges)
    assert is_bipartite(6, [(0, 1), (2, 3), (4, 5), (3, 4)])
