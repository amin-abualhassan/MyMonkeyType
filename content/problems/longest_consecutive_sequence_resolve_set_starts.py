# ---
# id: lc.longest-consecutive-sequence.resolve-set-starts
# title: "Longest Consecutive Sequence (re-solve: a set, counting from run starts)"
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [set]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 128, slug: longest-consecutive-sequence}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.longest-consecutive-sequence
# drill_type: resolve
# recall: true
# requires: [set]
# forbids: [sort, sorted]
# prompt: Re-solve Longest Consecutive Sequence from a blank editor, in this style -
#   put the numbers in a set, loop over the set, and only at a value whose num - 1 is
#   missing count upward while num + length is in the set.
# notes: Each run is walked once, from its start, so the whole thing is O(n). Loop
#   over the set rather than the list, or repeated run starts redo the same walk.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def longestConsecutive(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        num_set = set(nums)
        res = 0
        for num in num_set:
            if num - 1 not in num_set:
                length = 1
                while num + length in num_set:
                    length += 1
                res = max(res, length)
        return res


# @type-end


# @tests
def brute_longest_consecutive(nums):
    res = 0
    for start in nums:
        length = 0
        while start + length in nums:
            length += 1
        res = max(res, length)
    return res


def test_examples():
    s = Solution()
    assert s.longestConsecutive([12, 3, 11, 10, 5, 13]) == 4
    assert s.longestConsecutive([0, -1, 1, 7, 8]) == 3
    assert s.longestConsecutive([50, 40, 30]) == 1


def test_edges():
    s = Solution()
    assert s.longestConsecutive([]) == 0
    assert s.longestConsecutive([-4]) == 1
    assert s.longestConsecutive([5, 5]) == 1
    assert s.longestConsecutive([-3, -2, -2, -1, -1]) == 3


def test_random_against_brute():
    rng = random.Random(1281)
    for _ in range(300):
        nums = [rng.randint(-5, 7) for _ in range(rng.randint(0, 10))]
        assert Solution().longestConsecutive(nums) == brute_longest_consecutive(nums)
