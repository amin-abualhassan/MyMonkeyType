# ---
# id: lc.insert-interval
# title: Insert Interval
# kind: problem
# topics: [interval, array]
# patterns: [merge-intervals, interval]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 57, slug: insert-interval}
# related: [lc.merge-intervals, pattern.merge-intervals]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: A list of disjoint closed intervals [start, end] is sorted by start. Add one
#   more interval and return the list, still sorted and disjoint, merging the new
#   interval with every interval it overlaps or touches. Aim for linear time.
# notes: Three phases in one pass: copy intervals that end before the new one starts,
#   absorb every interval that starts at or before the (growing) new end, then copy
#   the rest. Touching ends merge, so the middle test is <=.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def insert(
        self, intervals: List[List[int]], newInterval: List[int]
    ) -> List[List[int]]:
        # @prefill-end
        # @type-start
        res = []
        i, n = 0, len(intervals)
        while i < n and intervals[i][1] < newInterval[0]:  # @blank
            res.append(intervals[i])
            i += 1
        start, end = newInterval
        while i < n and intervals[i][0] <= end:  # @blank
            start = min(start, intervals[i][0])
            end = max(end, intervals[i][1])
            i += 1
        res.append([start, end])
        res.extend(intervals[i:])
        return res


# @type-end


# @tests
def brute_insert(intervals, new):
    covered = set()
    for a, b in intervals + [new]:
        covered.update(range(2 * a, 2 * b + 1))
    runs = []
    for x in sorted(covered):
        if runs and x == runs[-1][1] + 1:
            runs[-1][1] = x
        else:
            runs.append([x, x])
    return [[a // 2, b // 2] for a, b in runs]


def random_disjoint(rng):
    points = sorted(rng.sample(range(0, 30), 2 * rng.randint(0, 5)))
    return [[points[i], points[i + 1]] for i in range(0, len(points), 2)]


def test_examples():
    s = Solution()
    assert s.insert([[1, 4], [7, 9]], [5, 6]) == [[1, 4], [5, 6], [7, 9]]
    assert s.insert([[1, 4], [7, 9]], [3, 8]) == [[1, 9]]
    assert s.insert([[1, 2], [4, 5], [8, 11], [13, 14]], [5, 9]) == [
        [1, 2],
        [4, 11],
        [13, 14],
    ]


def test_touching_and_edges():
    s = Solution()
    assert s.insert([[2, 4], [8, 9]], [4, 8]) == [[2, 9]]
    assert s.insert([[2, 4]], [0, 2]) == [[0, 4]]
    assert s.insert([[2, 4]], [4, 6]) == [[2, 6]]
    assert s.insert([], [3, 5]) == [[3, 5]]
    assert s.insert([[3, 4], [6, 7]], [0, 1]) == [[0, 1], [3, 4], [6, 7]]
    assert s.insert([[3, 4], [6, 7]], [9, 9]) == [[3, 4], [6, 7], [9, 9]]
    assert s.insert([[3, 4], [6, 7]], [0, 10]) == [[0, 10]]
    assert s.insert([[1, 10]], [4, 5]) == [[1, 10]]


def test_random_against_brute():
    s = Solution()
    rng = random.Random(57)
    for _ in range(400):
        intervals = random_disjoint(rng)
        a = rng.randint(0, 30)
        new = [a, rng.randint(a, 31)]
        expected = brute_insert([iv[:] for iv in intervals], new)
        assert s.insert(intervals, new) == expected
