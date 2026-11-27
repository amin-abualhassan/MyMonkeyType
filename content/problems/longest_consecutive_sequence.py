# ---
# id: lc.longest-consecutive-sequence
# title: Longest Consecutive Sequence
# kind: problem
# topics: [array, hashing]
# patterns: [hashing]
# structures: [set]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 128, slug: longest-consecutive-sequence}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: An unsorted list of integers may contain a run of values x, x+1, x+2, ... in
#   any positions. Find the length of the longest such run (repeated values count
#   once). Aim for O(n) instead of sorting.
# notes: Put the numbers in a set and start counting only at a value whose predecessor
#   is missing. Loop over the set, not the list, or duplicates of a run's start make
#   it quadratic.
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
            if num - 1 not in num_set:  # @blank
                length = 1
                while num + length in num_set:
                    length += 1
                res = max(res, length)
        return res


# @type-end


# @tests
def brute_longest_consecutive(nums):
    values = sorted(set(nums))
    res = 0
    for i in range(len(values)):
        j = i
        while j + 1 < len(values) and values[j + 1] == values[j] + 1:
            j += 1
        res = max(res, j - i + 1)
    return res


def test_examples():
    s = Solution()
    assert s.longestConsecutive([8, 30, 5, 7, 6, 31]) == 4
    assert s.longestConsecutive([-1, 0, -3, 1, -2]) == 5
    assert s.longestConsecutive([10, 20, 30]) == 1


def test_edges():
    s = Solution()
    assert s.longestConsecutive([]) == 0
    assert s.longestConsecutive([9]) == 1
    assert s.longestConsecutive([2, 2, 3, 3, 1]) == 3
    assert s.longestConsecutive([4, 4, 4]) == 1


def test_random_against_brute():
    rng = random.Random(128)
    for _ in range(400):
        nums = [rng.randint(-6, 6) for _ in range(rng.randint(0, 9))]
        assert Solution().longestConsecutive(nums) == brute_longest_consecutive(nums)
