# ---
# id: lc.merge-intervals.resolve-extend-or-append
# title: "Merge Intervals (re-solve: sort, then extend or append)"
# kind: problem
# topics: [interval, sorting]
# patterns: [merge-intervals, interval]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 56, slug: merge-intervals}
# complexity: {time: "O(n log n)", space: "O(n)"}
# variant_of: lc.merge-intervals
# drill_type: resolve
# recall: true
# forbids: [pop]
# prompt: Re-solve Merge Intervals from a blank editor, in this style - sort, then for
#   each interval either stretch the last one in the result list or append a new one.
# notes: Stretch with max(res[-1][1], end), since an interval can sit fully inside the
#   last one. Appending a fresh [start, end] keeps the input lists unchanged.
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
    groups = [list(iv) for iv in intervals]
    merged = True
    while merged:
        merged = False
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                a, b = groups[i], groups[j]
                if a[0] <= b[1] and b[0] <= a[1]:
                    groups[i] = [min(a[0], b[0]), max(a[1], b[1])]
                    groups.pop(j)
                    merged = True
                    break
            if merged:
                break
    return sorted(groups)


def test_nested_and_touching():
    s = Solution()
    assert s.merge([[2, 9], [3, 4]]) == [[2, 9]]
    assert s.merge([[5, 7], [1, 5]]) == [[1, 7]]
    assert s.merge([[8, 10], [1, 3], [2, 6]]) == [[1, 6], [8, 10]]


def test_edges_and_input_kept():
    s = Solution()
    assert s.merge([]) == []
    assert s.merge([[4, 4]]) == [[4, 4]]
    intervals = [[3, 5], [1, 4]]
    assert s.merge(intervals) == [[1, 5]]
    assert intervals == [[3, 5], [1, 4]]


def test_random_against_brute():
    rng = random.Random(561)
    for _ in range(300):
        intervals = []
        for _ in range(rng.randint(0, 7)):
            a = rng.randint(0, 12)
            intervals.append([a, rng.randint(a, 12)])
        assert Solution().merge(intervals) == brute_merge(intervals)
