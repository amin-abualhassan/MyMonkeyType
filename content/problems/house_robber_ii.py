# ---
# id: lc.house-robber-ii
# title: House Robber II
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 213, slug: house-robber-ii}
# related: [lc.house-robber, pattern.dp.non-adjacent-sum]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: The houses now stand in a circle, so the first and the last one are
#   neighbours too. Each holds some cash (never negative), and robbing two
#   neighbouring houses trips the alarm. Return the most cash you can collect.
# notes: The first and last house can't both be robbed, so solve the straight-line
#   version twice, once without the first house and once without the last. One house
#   alone is the special case.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def rob(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        if len(nums) == 1:
            return nums[0]

        def rob_line(houses: List[int]) -> int:
            prev, cur = 0, 0
            for num in houses:
                prev, cur = cur, max(cur, prev + num)
            return cur

        return max(rob_line(nums[1:]), rob_line(nums[:-1]))  # @blank


# @type-end


# @tests
def brute_rob_circle(nums):
    n = len(nums)
    best = 0
    for mask in range(1 << n):
        if mask & (mask >> 1):
            continue
        if n > 1 and mask & 1 and mask >> (n - 1) & 1:
            continue
        best = max(best, sum(nums[i] for i in range(n) if mask >> i & 1))
    return best


def test_examples():
    s = Solution()
    assert s.rob([6, 1, 1, 6]) == 7
    assert s.rob([9, 0, 0, 9]) == 9
    assert s.rob([1, 5, 1, 5, 1]) == 10
    assert s.rob([3, 4, 3]) == 4


def test_edges():
    s = Solution()
    assert s.rob([5]) == 5
    assert s.rob([2, 8]) == 8
    assert s.rob([0, 0]) == 0
    assert s.rob([4, 1, 1, 4, 1]) == 8


def test_random_against_brute():
    s = Solution()
    rng = random.Random(213)
    for _ in range(300):
        nums = [rng.randint(0, 9) for _ in range(rng.randint(1, 10))]
        assert s.rob(nums) == brute_rob_circle(nums)
