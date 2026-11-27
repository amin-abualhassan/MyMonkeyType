# ---
# id: lc.missing-number
# title: Missing Number
# kind: problem
# topics: [array, bit, math]
# patterns: [bit-manip]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 268, slug: missing-number}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: A list holds n distinct numbers drawn from 0..n, so exactly one value of
#   that range is absent. Find it in O(n) time with O(1) extra space.
# notes: XOR every index and every value together; each present number cancels with
#   its index. Start res at n, because the indices only go up to n - 1. The sum
#   formula n * (n + 1) // 2 - sum(nums) works as well.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def missingNumber(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = len(nums)  # @blank
        for i, num in enumerate(nums):
            res ^= i ^ num  # @blank
        return res


# @type-end


# @tests
def brute_missing(nums):
    present = set(nums)
    return next(x for x in range(len(nums) + 1) if x not in present)


def test_missing_number():
    s = Solution()
    assert s.missingNumber([3, 0, 1]) == 2
    assert s.missingNumber([4, 2, 1, 0]) == 3
    assert s.missingNumber([5, 1, 4, 0, 2]) == 3


def test_ends_of_range():
    s = Solution()
    assert s.missingNumber([0]) == 1
    assert s.missingNumber([1]) == 0
    assert s.missingNumber([0, 1, 2, 3]) == 4
    assert s.missingNumber([3, 2, 1]) == 0


def test_random_against_brute():
    rng = random.Random(268)
    for _ in range(400):
        n = rng.randint(1, 30)
        nums = list(range(n + 1))
        gone = nums.pop(rng.randint(0, n))
        rng.shuffle(nums)
        assert Solution().missingNumber(nums) == brute_missing(nums) == gone
