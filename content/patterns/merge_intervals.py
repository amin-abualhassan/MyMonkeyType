# ---
# id: pattern.merge-intervals
# title: Merge overlapping intervals
# kind: pattern
# topics: [interval, sorting]
# patterns: [merge-intervals, interval]
# structures: [list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Merge every group of overlapping or touching [start, end] intervals and
#   return the result sorted by start. Don't modify the input.
# notes: Sort by start; then each interval either overlaps the last merged one
#   (start <= its end: extend that end with max, since it may be nested) or opens a
#   new one. Use < instead of <= if touching intervals should stay apart.
# ---
import random


# @type-start
def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:
    res = []
    for start, end in sorted(intervals):
        if res and start <= res[-1][1]:
            res[-1][1] = max(res[-1][1], end)
        else:
            res.append([start, end])
    return res


# @type-end


# @tests
def test_merge_intervals():
    assert merge_intervals([[8, 9], [1, 4], [2, 5]]) == [[1, 5], [8, 9]]
    assert merge_intervals([[1, 3], [3, 5]]) == [[1, 5]]
    assert merge_intervals([[1, 10], [2, 3], [4, 6]]) == [[1, 10]]
    assert merge_intervals([[5, 6], [1, 2]]) == [[1, 2], [5, 6]]


def test_edges():
    assert merge_intervals([]) == []
    assert merge_intervals([[4, 6]]) == [[4, 6]]
    assert merge_intervals([[2, 2], [2, 2]]) == [[2, 2]]


def test_input_untouched():
    intervals = [[3, 7], [1, 4]]
    assert merge_intervals(intervals) == [[1, 7]]
    assert intervals == [[3, 7], [1, 4]]


def test_matches_point_coverage():
    rng = random.Random(23)
    for _ in range(200):
        intervals = []
        for _ in range(rng.randint(0, 6)):
            a = rng.randint(0, 20)
            intervals.append([a, a + rng.randint(0, 5)])
        res = merge_intervals(intervals)
        covered = {x for a, b in intervals for x in range(2 * a, 2 * b + 1)}
        assert covered == {x for a, b in res for x in range(2 * a, 2 * b + 1)}
        assert all(res[i][1] < res[i + 1][0] for i in range(len(res) - 1))
