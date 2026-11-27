# ---
# id: lc.k-closest-points-to-origin
# title: K Closest Points to Origin
# kind: problem
# topics: [heap, geometry]
# patterns: [top-k]
# structures: [heap]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 973, slug: k-closest-points-to-origin}
# related: [pattern.top-k-heap]
# complexity: {time: "O(n log k)", space: "O(k)"}
# prompt: From a list of [x, y] points on a plane, pick the k that lie nearest to (0,
#   0) by straight-line distance. The chosen set is unique; list it in any order.
# notes: Compare squared distances (no sqrt). A max-heap of size k, stored as negated
#   distances, keeps the k nearest: push each point and pop the farthest once it
#   holds more than k.
# ---
import heapq
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def kClosest(self, points: List[List[int]], k: int) -> List[List[int]]:
        # @prefill-end
        # @type-start
        heap = []
        for x, y in points:
            heapq.heappush(heap, (-(x * x + y * y), x, y))  # @blank
            if len(heap) > k:
                heapq.heappop(heap)
        return [[x, y] for _, x, y in heap]


# @type-end


# @tests
def closest(points, k):
    return sorted(Solution().kClosest(points, k))


def test_picks_nearest():
    assert closest([[2, 2], [-1, 1], [4, 0], [0, -3]], 2) == [[-1, 1], [2, 2]]
    assert closest([[5, 5], [1, 0], [-6, 1]], 1) == [[1, 0]]
    points = [[0, 4], [3, 3], [-2, -2], [1, -1]]
    assert closest(points, 3) == [[-2, -2], [0, 4], [1, -1]]


def test_edges():
    assert closest([[7, -7]], 1) == [[7, -7]]
    assert closest([[1, 2], [3, 1]], 2) == [[1, 2], [3, 1]]
    assert closest([[0, 0], [2, 1], [-1, 0]], 1) == [[0, 0]]
    assert closest([[1, 1], [1, 1], [5, 0]], 2) == [[1, 1], [1, 1]]


def dist(p):
    return p[0] * p[0] + p[1] * p[1]


def brute_closest(points, k):
    return sorted(points, key=dist)[:k]


def test_random_against_brute():
    rng = random.Random(973)
    for _ in range(300):
        n = rng.randint(1, 8)
        points = [[rng.randint(-5, 5), rng.randint(-5, 5)] for _ in range(n)]
        k = rng.randint(1, n)
        res = Solution().kClosest([p[:] for p in points], k)
        expected = brute_closest(points, k)
        assert sorted(map(dist, res)) == sorted(map(dist, expected))
        assert Counter(map(tuple, res)) <= Counter(map(tuple, points))
