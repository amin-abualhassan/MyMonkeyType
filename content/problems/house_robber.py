# ---
# id: lc.house-robber
# title: House Robber
# kind: problem
# topics: [dp, array]
# patterns: [dp-1d]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 198, slug: house-robber}
# related: [pattern.dp.non-adjacent-sum, lc.house-robber-ii]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Houses along a street each hold some cash (never negative). Robbing two
#   houses that stand next to each other sets off the alarm. Return the most cash
#   you can collect without doing that.
# notes: At each house either skip it (keep the best so far) or rob it on top of the
#   best from two houses back. prev and cur hold those two answers, so space is O(1).
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def rob(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        prev, cur = 0, 0
        for num in nums:
            prev, cur = cur, max(cur, prev + num)  # @blank
        return cur


# @type-end


# @tests
def brute_rob(nums):
    n = len(nums)
    best = 0
    for mask in range(1 << n):
        if mask & (mask >> 1):
            continue
        best = max(best, sum(nums[i] for i in range(n) if mask >> i & 1))
    return best


def test_examples():
    s = Solution()
    assert s.rob([2, 9, 3]) == 9
    assert s.rob([6, 1, 1, 6]) == 12
    assert s.rob([4, 10, 3, 1, 5]) == 15
    assert s.rob([3, 0, 0, 3, 0]) == 6


def test_edges():
    s = Solution()
    assert s.rob([]) == 0
    assert s.rob([7]) == 7
    assert s.rob([0, 0, 0]) == 0
    assert s.rob([5, 5]) == 5


def test_random_against_brute():
    s = Solution()
    rng = random.Random(198)
    for _ in range(300):
        nums = [rng.randint(0, 9) for _ in range(rng.randint(0, 10))]
        assert s.rob(nums) == brute_rob(nums)
