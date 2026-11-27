# ---
# id: lc.majority-element
# title: Majority Element
# kind: problem
# topics: [array]
# patterns: [counting]
# structures: [array]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 169, slug: majority-element}
# tags: [boyer-moore]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: In a non-empty list of integers, one value fills more than half of the
#   positions. Return that value, ideally in linear time with constant extra space.
# notes: Boyer-Moore voting: keep a candidate and a counter, and pick a new candidate
#   whenever the counter is zero. Equal values add one, others cancel one; the
#   majority outlasts every cancellation.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def majorityElement(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res, count = 0, 0
        for num in nums:
            if count == 0:
                res = num
            count += 1 if num == res else -1  # @blank
        return res


# @type-end


# @tests
def brute_majority(nums):
    value, freq = Counter(nums).most_common(1)[0]
    assert freq * 2 > len(nums)
    return value


def test_examples():
    s = Solution()
    assert s.majorityElement([2, 9, 2]) == 2
    assert s.majorityElement([-4, 1, -4, -4, 1]) == -4
    assert s.majorityElement([1, 1, 2, 2, 2]) == 2


def test_edges():
    s = Solution()
    assert s.majorityElement([3]) == 3
    assert s.majorityElement([0, 0]) == 0
    assert s.majorityElement([7, 5, 7, 6, 7]) == 7


def test_random_against_brute():
    rng = random.Random(169)
    for _ in range(400):
        n = rng.randint(1, 9)
        major = rng.randint(-3, 3)
        nums = [major] * rng.randint(n // 2 + 1, n)
        nums += [rng.randint(-3, 3) for _ in range(n - len(nums))]
        rng.shuffle(nums)
        assert Solution().majorityElement(nums) == brute_majority(nums)
