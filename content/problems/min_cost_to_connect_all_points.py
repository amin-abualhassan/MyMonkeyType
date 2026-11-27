# ---
# id: lc.min-cost-to-connect-all-points
# title: Min Cost to Connect All Points
# kind: problem
# topics: [graph, mst, geometry]
# patterns: [greedy]
# structures: [heap, set]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 1584, slug: min-cost-to-connect-all-points}
# complexity: {time: "O(n^2 log n)", space: "O(n^2)"}
# prompt: points lists n points [x, y] on an integer grid. A link between two points
#   costs their Manhattan distance, |x1 - x2| + |y1 - y2|. Return the smallest total
#   cost of links that ties all the points into one connected network.
# notes: Every pair is a possible edge, so run Prim from point 0 with a heap of
#   (distance, point). Skip points already in the tree and add the cost when a point
#   is popped, not when it is pushed.
# related: [algo.graph.prim, algo.graph.kruskal]
# ---
import heapq
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def minCostConnectPoints(self, points: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        n = len(points)
        seen = set()
        heap = [(0, 0)]
        res = 0
        while len(seen) < n:
            cost, i = heapq.heappop(heap)
            if i in seen:
                continue
            seen.add(i)
            res += cost  # @blank
            x1, y1 = points[i]
            for j in range(n):
                if j not in seen:
                    x2, y2 = points[j]
                    heapq.heappush(heap, (abs(x1 - x2) + abs(y1 - y2), j))  # @blank
        return res


# @type-end


# @tests
def brute_min_cost(points):
    n = len(points)
    edges = []
    for i, j in combinations(range(n), 2):
        (x1, y1), (x2, y2) = points[i], points[j]
        edges.append((i, j, abs(x1 - x2) + abs(y1 - y2)))
    best = 0 if n == 1 else float("inf")
    for tree in combinations(edges, n - 1):
        parent = list(range(n))

        def find(x):
            while parent[x] != x:
                x = parent[x]
            return x

        joined = 0
        for i, j, _ in tree:
            ri, rj = find(i), find(j)
            if ri != rj:
                parent[ri] = rj
                joined += 1
        if joined == n - 1:
            best = min(best, sum(w for _, _, w in tree))
    return best


def test_min_cost():
    s = Solution()
    assert s.minCostConnectPoints([[0, 0], [3, 0], [3, 4]]) == 7
    assert s.minCostConnectPoints([[0, 0], [1, 1], [5, 1], [5, 5]]) == 10
    assert s.minCostConnectPoints([[-2, -2], [2, 2], [0, 0]]) == 8


def test_edges():
    s = Solution()
    assert s.minCostConnectPoints([[7, -3]]) == 0
    assert s.minCostConnectPoints([[1, 1], [4, 5]]) == 7
    assert s.minCostConnectPoints([[2, 2], [2, 2], [2, 3]]) == 1
    assert s.minCostConnectPoints([[0, 0], [0, 10], [0, 4], [0, 7]]) == 10


def test_random_against_brute():
    rng = random.Random(1584)
    for _ in range(250):
        n = rng.randint(1, 5)
        points = [[rng.randint(-5, 5), rng.randint(-5, 5)] for _ in range(n)]
        assert Solution().minCostConnectPoints(points) == brute_min_cost(points)
