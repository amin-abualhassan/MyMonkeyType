# ---
# id: lc.longest-consecutive-sequence.resolve-sort-scan
# title: "Longest Consecutive Sequence (re-solve: sort, then scan)"
# kind: problem
# topics: [array, sorting]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 128, slug: longest-consecutive-sequence}
# complexity: {time: "O(n log n)", space: "O(1) besides the sort"}
# variant_of: lc.longest-consecutive-sequence
# drill_type: resolve
# recall: true
# forbids: [set]
# prompt: Re-solve Longest Consecutive Sequence from a blank editor, in this style -
#   return 0 for an empty list, sort nums, then scan neighbours: one more than the
#   previous grows the run, an equal value changes nothing, anything else restarts it.
# notes: Simple and no extra set, but O(n log n). The trap is duplicates: an equal
#   neighbour must neither extend the run nor reset it.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        if not nums:
            return 0
        nums.sort()
        res, length = 1, 1
        for i in range(1, len(nums)):
            if nums[i] == nums[i - 1] + 1:
                length += 1
                res = max(res, length)
            elif nums[i] != nums[i - 1]:
                length = 1
        return res


# @type-end


# @tests
def brute_longest_consecutive(nums):
    present = set(nums)
    res = 0
    for lo in present:
        for hi in present:
            if all(x in present for x in range(lo, hi + 1)):
                res = max(res, hi - lo + 1)
    return res


def test_examples():
    s = Solution()
    assert s.longestConsecutive([6, 4, 5, 20, 21]) == 3
    assert s.longestConsecutive([-5, -4, 10, -3, -6]) == 4
    assert s.longestConsecutive([3, 1]) == 1


def test_edges():
    s = Solution()
    assert s.longestConsecutive([]) == 0
    assert s.longestConsecutive([7]) == 1
    assert s.longestConsecutive([1, 1, 2, 2, 3]) == 3
    assert s.longestConsecutive([2, 2, 2]) == 1


def test_random_against_brute():
    rng = random.Random(1282)
    for _ in range(300):
        nums = [rng.randint(-6, 6) for _ in range(rng.randint(0, 10))]
        expected = brute_longest_consecutive(nums)
        assert Solution().longestConsecutive(nums[:]) == expected
