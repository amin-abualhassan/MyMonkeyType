# ---
# id: lc.3sum
# title: 3Sum
# kind: problem
# topics: [array, sorting]
# patterns: [two-pointers]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 15, slug: 3sum}
# complexity: {time: "O(n^2)", space: "O(1) besides sorting and the output"}
# prompt: From a list of integers, collect every distinct triple of values, taken from
#   three different positions, that adds up to zero. Each triple may appear only once
#   however its values are ordered; the order of the triples is free.
# notes: Sort, fix the first value and close in on the rest with two pointers. Skip a
#   first value equal to the previous one, and after a hit move l past equal values,
#   so no triple is reported twice.
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def threeSum(self, nums: List[int]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        nums.sort()
        res = []
        for i in range(len(nums) - 2):
            if i > 0 and nums[i] == nums[i - 1]:  # @blank
                continue
            l, r = i + 1, len(nums) - 1
            while l < r:
                total = nums[i] + nums[l] + nums[r]
                if total < 0:
                    l += 1
                elif total > 0:
                    r -= 1
                else:
                    res.append([nums[i], nums[l], nums[r]])
                    l += 1
                    r -= 1
                    while l < r and nums[l] == nums[l - 1]:  # @blank
                        l += 1
        return res


# @type-end


# @tests
def normalise(triples):
    return sorted(tuple(sorted(t)) for t in triples)


def brute_three_sum(nums):
    return sorted({tuple(sorted(c)) for c in combinations(nums, 3) if sum(c) == 0})


def test_examples():
    s = Solution()
    assert normalise(s.threeSum([-2, 0, 1, 1, 2])) == [(-2, 0, 2), (-2, 1, 1)]
    assert normalise(s.threeSum([3, -1, -2, 5, -4])) == [(-4, -1, 5), (-2, -1, 3)]
    assert normalise(s.threeSum([-1, -1, 2, 2, -1])) == [(-1, -1, 2)]


def test_edges():
    s = Solution()
    assert s.threeSum([]) == []
    assert s.threeSum([0, 0]) == []
    assert s.threeSum([1, 2, -1]) == []
    assert normalise(s.threeSum([0, 0, 0, 0])) == [(0, 0, 0)]


def test_random_against_brute():
    rng = random.Random(15)
    for _ in range(400):
        nums = [rng.randint(-4, 4) for _ in range(rng.randint(0, 9))]
        got = Solution().threeSum(list(nums))
        assert normalise(got) == brute_three_sum(nums)
