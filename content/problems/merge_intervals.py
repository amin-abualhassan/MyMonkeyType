# ---
# id: lc.merge-intervals
# title: Merge Intervals
# kind: problem
# topics: [interval, sorting]
# patterns: [merge-intervals, interval]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 56, slug: merge-intervals}
# related: [pattern.merge-intervals, lc.insert-interval]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: You get closed intervals [start, end] in no particular order. Combine every
#   group that overlaps or touches into one interval and return the resulting
#   disjoint intervals sorted by start.
# notes: Sort by start; each interval either overlaps the last merged one (start <= its
#   end) and extends it with max, since it may sit fully inside, or starts a new one.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        res = []
        for start, end in sorted(intervals):
            if res and start <= res[-1][1]:  # @blank
                res[-1][1] = max(res[-1][1], end)  # @blank
            else:
                res.append([start, end])
        return res


# @type-end


# @tests
def brute_merge(intervals):
    # doubled coordinates: touching intervals share a point, a gap leaves one out
    covered = set()
    for a, b in intervals:
        covered.update(range(2 * a, 2 * b + 1))
    runs = []
    for x in sorted(covered):
        if runs and x == runs[-1][1] + 1:
            runs[-1][1] = x
        else:
            runs.append([x, x])
    return [[a // 2, b // 2] for a, b in runs]


def test_examples():
    s = Solution()
    assert s.merge([[9, 12], [2, 5], [4, 7], [14, 15]]) == [[2, 7], [9, 12], [14, 15]]
    assert s.merge([[3, 6], [6, 8]]) == [[3, 8]]
    assert s.merge([[1, 20], [3, 4], [10, 12]]) == [[1, 20]]
    assert s.merge([[5, 6], [1, 2], [3, 4]]) == [[1, 2], [3, 4], [5, 6]]


def test_edges():
    s = Solution()
    assert s.merge([[4, 9]]) == [[4, 9]]
    assert s.merge([[2, 2], [2, 2]]) == [[2, 2]]
    assert s.merge([[0, 0], [1, 1]]) == [[0, 0], [1, 1]]
    assert s.merge([[1, 5], [2, 3], [4, 8]]) == [[1, 8]]
    assert s.merge([]) == []


def test_random_against_brute():
    s = Solution()
    rng = random.Random(56)
    for _ in range(400):
        intervals = []
        for _ in range(rng.randint(1, 7)):
            a = rng.randint(0, 15)
            intervals.append([a, rng.randint(a, 15)])
        expected = brute_merge(intervals)
        assert s.merge(intervals) == expected
