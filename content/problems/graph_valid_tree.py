# ---
# id: lc.graph-valid-tree
# title: Graph Valid Tree
# kind: problem
# topics: [graph, tree, connectivity, cycle]
# patterns: [dfs, iterative-traversal]
# structures: [adjacency-list, stack, set]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 261, slug: graph-valid-tree}
# complexity: {time: "O(V + E)", space: "O(V + E)"}
# prompt: Nodes 0..n-1 are joined by a list of undirected edges [a, b], with no
#   self-loops and no repeated edges. Return True exactly when the edges make one
#   tree: every node is connected to every other and there is no cycle.
# notes: A tree on n nodes has exactly n - 1 edges. Once the count is right, the graph
#   is a tree exactly when it is connected, so one traversal from node 0 decides it.
# related: [lc.number-of-connected-components-in-an-undirected-graph]
# ---
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def validTree(self, n: int, edges: List[List[int]]) -> bool:
        # @prefill-end
        # @type-start
        if len(edges) != n - 1:  # @blank
            return False
        adj = defaultdict(list)
        for a, b in edges:
            adj[a].append(b)
            adj[b].append(a)
        seen = {0}
        stack = [0]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    stack.append(v)
        return len(seen) == n  # @blank


# @type-end


# @tests
def brute_valid_tree(n, edges):
    adj = defaultdict(list)
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)

    def count_paths(u, target, on_path):
        if u == target:
            return 1
        total = 0
        for v in adj[u]:
            if v not in on_path:
                on_path.add(v)
                total += count_paths(v, target, on_path)
                on_path.remove(v)
        return total

    pairs = [(a, b) for a in range(n) for b in range(a + 1, n)]
    return all(count_paths(a, b, {a}) == 1 for a, b in pairs)


def test_trees():
    s = Solution()
    assert s.validTree(1, []) is True
    assert s.validTree(5, [[4, 2], [2, 0], [2, 3], [3, 1]]) is True
    assert s.validTree(3, [[1, 0], [2, 1]]) is True


def test_not_trees():
    s = Solution()
    assert s.validTree(2, []) is False
    assert s.validTree(4, [[0, 1], [1, 2], [2, 0]]) is False
    assert s.validTree(3, [[0, 1], [1, 2], [0, 2]]) is False
    assert s.validTree(4, [[0, 1], [2, 3]]) is False


def random_edges(rng, n):
    all_pairs = [[a, b] for a in range(n) for b in range(a + 1, n)]
    if rng.random() < 0.5:
        edges = [[rng.randrange(v), v] for v in range(1, n)]
        if edges and rng.random() < 0.3:
            edges.pop(rng.randrange(len(edges)))
        if rng.random() < 0.3:
            extra = rng.choice(all_pairs) if all_pairs else None
            if extra and extra not in edges:
                edges.append(extra)
    else:
        size = min(len(all_pairs), max(0, n - 1 + rng.randint(-1, 1)))
        edges = rng.sample(all_pairs, size)
    for edge in edges:
        rng.shuffle(edge)
    rng.shuffle(edges)
    return edges


def test_random_against_brute():
    rng = random.Random(261)
    for _ in range(400):
        n = rng.randint(1, 6)
        edges = random_edges(rng, n)
        assert Solution().validTree(n, edges) is brute_valid_tree(n, edges)
