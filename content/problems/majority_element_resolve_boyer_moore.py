# ---
# id: lc.majority-element.resolve-boyer-moore
# title: "Majority Element (re-solve: Boyer-Moore voting)"
# kind: problem
# topics: [array]
# patterns: [counting]
# structures: [array]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 169, slug: majority-element}
# tags: [boyer-moore]
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.majority-element
# drill_type: resolve
# recall: true
# forbids: [Counter, sort, sorted]
# prompt: Re-solve Majority Element from a blank editor, in this style - Boyer-Moore
#   voting with a candidate res and a counter: take the current number as the new
#   candidate when the counter is zero, then add one for a match and subtract one
#   otherwise.
# notes: Every non-majority value can cancel at most one majority vote, so the
#   majority is the candidate left standing. O(1) space, but it trusts that a majority
#   exists.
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
            count += 1 if num == res else -1
        return res


# @type-end


# @tests
def brute_majority(nums):
    value, freq = Counter(nums).most_common(1)[0]
    assert freq * 2 > len(nums)
    return value


def test_examples():
    s = Solution()
    assert s.majorityElement([6, 6, 1]) == 6
    assert s.majorityElement([8, 2, 8, 2, 8]) == 8
    assert s.majorityElement([3, 9, 9, 3, 9]) == 9


def test_edges():
    s = Solution()
    assert s.majorityElement([1]) == 1
    assert s.majorityElement([0, 0]) == 0
    assert s.majorityElement([-5, -5, -5, 9]) == -5
    assert s.majorityElement([2, 7, 7]) == 7


def test_random_against_brute():
    rng = random.Random(1692)
    for _ in range(300):
        n = rng.randint(1, 9)
        major = rng.randint(-3, 3)
        nums = [major] * rng.randint(n // 2 + 1, n)
        nums += [rng.randint(-3, 3) for _ in range(n - len(nums))]
        rng.shuffle(nums)
        assert Solution().majorityElement(nums) == brute_majority(nums)
