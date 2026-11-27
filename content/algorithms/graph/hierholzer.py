# ---
# id: algo.graph.hierholzer
# title: Eulerian path in a directed graph (Hierholzer)
# kind: algorithm
# topics: [graph, cycle]
# patterns: [eulerian-path, dfs]
# structures: [adjacency-list, stack, edge-list]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Given n nodes 0..n-1 and directed edges (u, v), return a walk as a list of
#   nodes that uses every edge exactly once, or [] if no such walk exists (or there
#   are no edges).
# notes: A path exists when every node has out = in, except at most one start with
#   out - in = 1 and one end with in - out = 1, and all edges are connected. Walk
#   with a stack; when a node has no unused edge left, pop it into the answer. The
#   answer comes out reversed; fewer than E + 1 nodes means disconnected edges.
# related: [algo.graph.dfs-iterative]
# ---
import random
from collections import Counter, defaultdict
from itertools import permutations


# @type-start
def eulerian_path(n: int, edges: list[tuple[int, int]]) -> list[int]:
    if not edges:
        return []
    adj = defaultdict(list)
    out_deg = [0] * n
    in_deg = [0] * n
    for u, v in edges:
        adj[u].append(v)
        out_deg[u] += 1
        in_deg[v] += 1
    if sum(abs(out_deg[u] - in_deg[u]) for u in range(n)) > 2:
        return []
    start = edges[0][0]
    for u in range(n):
        if out_deg[u] - in_deg[u] == 1:
            start = u
    stack = [start]
    res = []
    while stack:
        u = stack[-1]
        if adj[u]:
            stack.append(adj[u].pop())  # @blank
        else:
            res.append(stack.pop())  # @blank
    res.reverse()
    return res if len(res) == len(edges) + 1 else []


# @type-end


# @tests
def uses_every_edge_once(path, edges):
    walked = Counter(zip(path, path[1:]))
    return len(path) == len(edges) + 1 and walked == Counter(edges)


def brute_has_path(edges):
    for order in permutations(edges):
        if all(order[i][1] == order[i + 1][0] for i in range(len(order) - 1)):
            return True
    return False


def test_path_with_start_and_end():
    edges = [(0, 1), (1, 2), (2, 0), (0, 3)]
    path = eulerian_path(4, edges)
    assert path[0] == 0 and path[-1] == 3
    assert uses_every_edge_once(path, edges)


def test_circuit_with_loops_and_parallel_edges():
    edges = [(0, 1), (1, 0), (0, 1), (1, 0), (1, 1)]
    path = eulerian_path(2, edges)
    assert path[0] == path[-1]
    assert uses_every_edge_once(path, edges)


def test_no_path_and_single_loop():
    assert eulerian_path(3, []) == []
    assert eulerian_path(3, [(0, 1), (0, 2)]) == []
    assert eulerian_path(4, [(0, 1), (1, 0), (2, 3), (3, 2)]) == []
    assert eulerian_path(1, [(0, 0)]) == [0, 0]


def test_matches_brute_force():
    rng = random.Random(106)
    for _ in range(300):
        n = rng.randint(1, 4)
        edges = [(rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(1, 6))]
        path = eulerian_path(n, edges)
        assert bool(path) == brute_has_path(edges)
        if path:
            assert uses_every_edge_once(path, edges)
