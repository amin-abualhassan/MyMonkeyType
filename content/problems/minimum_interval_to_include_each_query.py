# ---
# id: lc.minimum-interval-to-include-each-query
# title: Minimum Interval to Include Each Query
# kind: problem
# topics: [interval, heap, sorting]
# patterns: [sweep-line, interval]
# structures: [heap, hashmap]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 1851, slug: minimum-interval-to-include-each-query}
# related: [lc.meeting-rooms-ii]
# complexity: {time: "O(n log n + q log q)", space: "O(n + q)"}
# prompt: Closed integer intervals [l, r] have size r - l + 1. For each query point,
#   report the size of the smallest interval that contains it, or -1 when none does.
#   Answers go in the same order as the queries.
# notes: Answer the queries offline in increasing order. Push every interval that has
#   started onto a min-heap keyed by (size, right end); pop tops that already ended
#   before the query. The top is then the answer. A dict maps each query back.
# ---
import heapq
import random
from typing import List


# @prefill-start
class Solution:
    def minInterval(self, intervals: List[List[int]], queries: List[int]) -> List[int]:
        # @prefill-end
        # @type-start
        intervals.sort()
        heap = []
        res = {}
        i = 0
        for q in sorted(queries):
            while i < len(intervals) and intervals[i][0] <= q:
                start, end = intervals[i]
                heapq.heappush(heap, (end - start + 1, end))  # @blank
                i += 1
            while heap and heap[0][1] < q:  # @blank
                heapq.heappop(heap)
            res[q] = heap[0][0] if heap else -1
        return [res[q] for q in queries]


# @type-end


# @tests
def brute_min_interval(intervals, queries):
    res = []
    for q in queries:
        sizes = [b - a + 1 for a, b in intervals if a <= q <= b]
        res.append(min(sizes) if sizes else -1)
    return res


def test_examples():
    s = Solution()
    intervals = [[1, 8], [3, 5], [4, 4], [10, 12]]
    assert s.minInterval(intervals, [4, 5, 9, 1, 12]) == [1, 3, -1, 8, 3]
    assert s.minInterval([[2, 7], [6, 9]], [6, 8, 2]) == [4, 4, 6]


def test_edges():
    s = Solution()
    assert s.minInterval([], [3, 4]) == [-1, -1]
    assert s.minInterval([[5, 5]], [4, 5, 6]) == [-1, 1, -1]
    assert s.minInterval([[1, 3], [1, 3]], [3, 3, 1]) == [3, 3, 3]
    assert s.minInterval([[1, 6], [2, 3]], [3, 4, 2]) == [2, 6, 2]
    assert s.minInterval([[1, 2]], []) == []


def test_random_against_brute():
    s = Solution()
    rng = random.Random(1851)
    for _ in range(300):
        intervals = []
        for _ in range(rng.randint(0, 6)):
            a = rng.randint(1, 15)
            intervals.append([a, rng.randint(a, 16)])
        queries = [rng.randint(0, 17) for _ in range(rng.randint(0, 6))]
        expected = brute_min_interval(intervals, queries)
        assert s.minInterval([iv[:] for iv in intervals], queries) == expected
