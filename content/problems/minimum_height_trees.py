# ---
# id: lc.minimum-height-trees
# title: Minimum Height Trees
# kind: problem
# topics: [graph, tree, topological-order]
# patterns: [topo-sort, bfs]
# structures: [adjacency-list, set]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 310, slug: minimum-height-trees}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: An undirected tree has n nodes 0..n-1 joined by n - 1 edges. Rooting it at a
#   node gives a height: the number of edges on the longest path down to a leaf.
#   Return every node that, chosen as the root, gives the smallest possible height.
# notes: The answer is the tree's centre, one or two nodes. Peel off all current leaves
#   layer by layer (Kahn's algorithm on degrees) until at most two nodes remain.
# ---
import random
from collections import defaultdict, deque
from typing import List


# @prefill-start
class Solution:
    def findMinHeightTrees(self, n: int, edges: List[List[int]]) -> List[int]:
        # @prefill-end
        # @type-start
        if n == 1:
            return [0]
        adj = defaultdict(set)
        for a, b in edges:
            adj[a].add(b)
            adj[b].add(a)
        leaves = [i for i in range(n) if len(adj[i]) == 1]
        remaining = n
        while remaining > 2:  # @blank
            remaining -= len(leaves)
            new_leaves = []
            for leaf in leaves:
                nei = adj[leaf].pop()
                adj[nei].remove(leaf)
                if len(adj[nei]) == 1:  # @blank
                    new_leaves.append(nei)
            leaves = new_leaves
        return leaves


# @type-end


# @tests
def brute_min_height_roots(n, edges):
    adj = defaultdict(list)
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    heights = []
    for root in range(n):
        dist = {root: 0}
        q = deque([root])
        while q:
            u = q.popleft()
            for v in adj[u]:
                if v not in dist:
                    dist[v] = dist[u] + 1
                    q.append(v)
        heights.append(max(dist.values()))
    best = min(heights)
    return [root for root in range(n) if heights[root] == best]


def test_centres():
    s = Solution()
    assert s.findMinHeightTrees(5, [[2, 0], [2, 1], [2, 3], [2, 4]]) == [2]
    assert s.findMinHeightTrees(5, [[0, 3], [3, 1], [1, 4], [4, 2]]) == [1]
    assert sorted(s.findMinHeightTrees(4, [[0, 1], [1, 2], [2, 3]])) == [1, 2]
    two = s.findMinHeightTrees(5, [[0, 1], [1, 2], [2, 3], [1, 4]])
    assert sorted(two) == [1, 2]


def test_edges():
    s = Solution()
    assert s.findMinHeightTrees(1, []) == [0]
    assert sorted(s.findMinHeightTrees(2, [[1, 0]])) == [0, 1]
    assert s.findMinHeightTrees(3, [[0, 2], [2, 1]]) == [2]


def test_random_against_brute():
    rng = random.Random(310)
    for _ in range(300):
        n = rng.randint(1, 9)
        label = list(range(n))
        rng.shuffle(label)
        edges = [[label[v], label[rng.randrange(v)]] for v in range(1, n)]
        rng.shuffle(edges)
        res = sorted(Solution().findMinHeightTrees(n, edges))
        assert res == brute_min_height_roots(n, edges)
