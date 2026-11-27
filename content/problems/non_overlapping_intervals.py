# ---
# id: lc.non-overlapping-intervals
# title: Non Overlapping Intervals
# kind: problem
# topics: [interval, greedy, sorting]
# patterns: [greedy, interval]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 435, slug: non-overlapping-intervals}
# related: [lc.merge-intervals]
# complexity: {time: "O(n log n)", space: "O(1) besides sorting"}
# prompt: Each interval is [start, end] with start < end. Find the fewest intervals to
#   delete so that no two of the remaining ones overlap. Intervals that only share an
#   endpoint, like [1, 3] and [3, 5], do not count as overlapping.
# notes: Sort by end and keep greedily: the interval that ends first leaves the most
#   room for the rest. Keep one when its start >= the last kept end, otherwise
#   delete it.
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def eraseOverlapIntervals(self, intervals: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        intervals.sort(key=lambda x: x[1])  # @blank
        res = 0
        prev_end = -float("inf")
        for start, end in intervals:
            if start >= prev_end:  # @blank
                prev_end = end
            else:
                res += 1
        return res


# @type-end


# @tests
def brute_erase(intervals):
    n = len(intervals)
    for keep in range(n, 0, -1):
        for chosen in combinations(intervals, keep):
            pairs = combinations(chosen, 2)
            if all(a[1] <= b[0] or b[1] <= a[0] for a, b in pairs):
                return n - keep
    return 0


def test_examples():
    s = Solution()
    assert s.eraseOverlapIntervals([[1, 4], [2, 3], [3, 5], [6, 7]]) == 1
    assert s.eraseOverlapIntervals([[1, 10], [2, 3], [4, 5], [6, 7]]) == 1
    assert s.eraseOverlapIntervals([[1, 3], [2, 4], [3, 5], [4, 6]]) == 2


def test_edges():
    s = Solution()
    assert s.eraseOverlapIntervals([[5, 7], [5, 7], [5, 7], [5, 7]]) == 3
    assert s.eraseOverlapIntervals([[1, 3], [3, 5], [5, 8]]) == 0
    assert s.eraseOverlapIntervals([[-4, -1], [-2, 0]]) == 1
    assert s.eraseOverlapIntervals([[2, 9]]) == 0
    assert s.eraseOverlapIntervals([]) == 0


def test_random_against_brute():
    s = Solution()
    rng = random.Random(435)
    for _ in range(300):
        intervals = []
        for _ in range(rng.randint(1, 7)):
            a = rng.randint(-3, 10)
            intervals.append([a, rng.randint(a + 1, 12)])
        expected = brute_erase([iv[:] for iv in intervals])
        assert s.eraseOverlapIntervals(intervals) == expected
