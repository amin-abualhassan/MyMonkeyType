# ---
# id: lc.maximum-subarray.resolve-kadane
# title: "Maximum Subarray (re-solve: Kadane)"
# kind: problem
# topics: [array, dp, greedy]
# patterns: [dp-1d, greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 53, slug: maximum-subarray}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.maximum-subarray
# drill_type: resolve
# recall: true
# forbids: [min]
# prompt: Re-solve Maximum Subarray from a blank editor, in this style - Kadane, where
#   the best sum ending at each element either extends the previous run or restarts.
# notes: cur = max(x, cur + x) drops a negative prefix; res starts at nums[0] so an
#   all-negative list returns its largest element, not 0. O(n) time, O(1) space.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = nums[0]
        cur = 0
        for x in nums:
            cur = max(x, cur + x)  # @blank
            res = max(res, cur)
        return res


# @type-end


# @tests
def brute_max_subarray(nums):
    best = nums[0]
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            best = max(best, total)
    return best


def test_restart_after_dip():
    s = Solution()
    assert s.maxSubArray([4, -9, 3, 3]) == 6
    assert s.maxSubArray([5, -2, 6]) == 9
    assert s.maxSubArray([-2, 7, -8, 1, 5]) == 7


def test_all_negative_and_single():
    s = Solution()
    assert s.maxSubArray([-4, -2, -9]) == -2
    assert s.maxSubArray([3]) == 3
    assert s.maxSubArray([0, -1, 0]) == 0


def test_random_against_brute():
    rng = random.Random(531)
    for _ in range(300):
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(1, 9))]
        assert Solution().maxSubArray(nums) == brute_max_subarray(nums)
