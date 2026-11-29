# ---
# id: lc.merge-intervals.resolve-stack
# title: "Merge Intervals (re-solve: sort, then a stack)"
# kind: problem
# topics: [interval, sorting, stack]
# patterns: [merge-intervals, interval]
# structures: [stack]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 56, slug: merge-intervals}
# complexity: {time: "O(n log n)", space: "O(n)"}
# variant_of: lc.merge-intervals
# drill_type: resolve
# recall: true
# requires: [pop]
# prompt: Re-solve Merge Intervals from a blank editor, in this style - sort, then keep
#   a stack: on overlap pop the top and push back the merged interval, otherwise
#   push the new one.
# notes: Same idea as extending the last result, phrased as pop and push; the stack is
#   always sorted and disjoint, so only its top can overlap the next interval.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def merge(self, intervals: List[List[int]]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        stack = []
        for start, end in sorted(intervals):
            if stack and start <= stack[-1][1]:  # @blank
                top_start, top_end = stack.pop()
                stack.append([top_start, max(top_end, end)])  # @blank
            else:
                stack.append([start, end])
        return stack


# @type-end


# @tests
def brute_merge(intervals):
    covered = set()
    for a, b in intervals:
        covered.update(range(2 * a, 2 * b + 1))
    res = []
    for x in sorted(covered):
        if res and x == res[-1][1] + 1:
            res[-1][1] = x
        else:
            res.append([x, x])
    return [[a // 2, b // 2] for a, b in res]


def test_chain_of_overlaps():
    s = Solution()
    assert s.merge([[6, 8], [1, 3], [3, 5], [4, 6]]) == [[1, 8]]
    assert s.merge([[1, 10], [2, 3], [11, 12]]) == [[1, 10], [11, 12]]
    assert s.merge([[7, 9], [0, 2]]) == [[0, 2], [7, 9]]


def test_edges():
    s = Solution()
    assert s.merge([]) == []
    assert s.merge([[0, 0], [0, 0], [0, 0]]) == [[0, 0]]
    assert s.merge([[2, 3], [4, 5]]) == [[2, 3], [4, 5]]


def test_random_against_brute():
    rng = random.Random(562)
    for _ in range(300):
        intervals = []
        for _ in range(rng.randint(0, 7)):
            a = rng.randint(0, 12)
            intervals.append([a, rng.randint(a, 12)])
        assert Solution().merge(intervals) == brute_merge(intervals)
