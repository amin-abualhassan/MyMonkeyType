# ---
# id: pattern.dp.tree-dp
# title: Tree DP (maximum weight independent set, take or skip)
# kind: pattern
# topics: [dp, tree, graph]
# patterns: [tree-dp, dfs]
# structures: [adjacency-list, edge-list]
# difficulty: medium
# sources: [core]
# tags: [house-robber-tree]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: A tree has n nodes 0..n-1 joined by n - 1 undirected edges, and node u is
#   worth values[u] (may be negative). Pick nodes so that no two picked nodes share
#   an edge; return the largest total worth (0 when picking nothing is best).
# notes: Each DFS call returns a pair (take, skip) for its subtree. Taking u forces
#   every child to be skipped; skipping u lets each child choose max(take, skip).
#   Pass the parent instead of keeping a seen set. Deep trees need
#   sys.setrecursionlimit or an explicit postorder.
# related: [pattern.dp.non-adjacent-sum]
# ---
import random
from collections import defaultdict


# @type-start
def max_independent_set(n: int, edges: list[tuple[int, int]], values: list[int]) -> int:
    adj = defaultdict(list)
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)

    def dfs(u: int, parent: int) -> tuple[int, int]:
        take, skip = values[u], 0
        for v in adj[u]:
            if v != parent:
                child_take, child_skip = dfs(v, u)
                take += child_skip  # @blank
                skip += max(child_take, child_skip)  # @blank
        return take, skip

    return max(dfs(0, -1)) if n else 0


# @type-end


# @tests
def random_tree(rng, n):
    labels = list(range(n))
    rng.shuffle(labels)
    return [(labels[rng.randrange(i)], labels[i]) for i in range(1, n)]


def brute_independent_set(n, edges, values):
    best = 0
    for mask in range(1 << n):
        if all(not (mask >> u & 1 and mask >> v & 1) for u, v in edges):
            best = max(best, sum(values[u] for u in range(n) if mask >> u & 1))
    return best


def test_star_and_path():
    star = [(0, 1), (0, 2), (0, 3)]
    assert max_independent_set(4, star, [5, 2, 2, 2]) == 6
    assert max_independent_set(4, star, [7, 2, 2, 2]) == 7
    path = [(0, 1), (1, 2), (2, 3), (3, 4)]
    assert max_independent_set(5, path, [3, 9, 4, 1, 8]) == 17


def test_edge_cases():
    assert max_independent_set(0, [], []) == 0
    assert max_independent_set(1, [], [4]) == 4
    assert max_independent_set(1, [], [-4]) == 0
    assert max_independent_set(2, [(1, 0)], [3, 5]) == 5


def test_negative_values_are_skipped():
    edges = [(0, 1), (0, 2), (2, 3)]
    assert max_independent_set(4, edges, [-5, 4, -1, 6]) == 10
    assert max_independent_set(4, edges, [-1, -2, -3, -4]) == 0


def test_matches_brute_force():
    rng = random.Random(117)
    for _ in range(300):
        n = rng.randint(1, 9)
        edges = random_tree(rng, n)
        values = [rng.randint(-5, 10) for _ in range(n)]
        expected = brute_independent_set(n, edges, values)
        assert max_independent_set(n, edges, values) == expected
