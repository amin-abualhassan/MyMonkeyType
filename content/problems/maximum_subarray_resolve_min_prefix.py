# ---
# id: lc.maximum-subarray.resolve-min-prefix
# title: "Maximum Subarray (re-solve: prefix sums and the smallest prefix)"
# kind: problem
# topics: [array]
# patterns: [prefix-sum]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 53, slug: maximum-subarray}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.maximum-subarray
# drill_type: resolve
# recall: true
# requires: [min]
# prompt: Re-solve Maximum Subarray from a blank editor, in this style - a running
#   prefix sum minus the smallest prefix sum seen before it.
# notes: A run's sum is prefix[j] - prefix[i], best with the smallest earlier prefix
#   (the empty prefix 0 included). Update res before min_prefix so the run is non-empty.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def maxSubArray(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = nums[0]
        prefix = 0
        min_prefix = 0
        for x in nums:
            prefix += x
            res = max(res, prefix - min_prefix)  # @blank
            min_prefix = min(min_prefix, prefix)
        return res


# @type-end


# @tests
def brute_max_subarray(nums):
    n = len(nums)
    return max(sum(nums[i : j + 1]) for i in range(n) for j in range(i, n))


def test_best_run_in_the_middle():
    s = Solution()
    assert s.maxSubArray([-3, 4, -1, 2, -5, 1]) == 5
    assert s.maxSubArray([1, -6, 2, 2]) == 4
    assert s.maxSubArray([6, -1, -1, 6]) == 10


def test_non_empty_run():
    s = Solution()
    assert s.maxSubArray([-5]) == -5
    assert s.maxSubArray([-8, -3, -6]) == -3
    assert s.maxSubArray([-1, 0, -1]) == 0


def test_random_against_brute():
    rng = random.Random(532)
    for _ in range(300):
        nums = [rng.randint(-9, 9) for _ in range(rng.randint(1, 9))]
        assert Solution().maxSubArray(nums) == brute_max_subarray(nums)
