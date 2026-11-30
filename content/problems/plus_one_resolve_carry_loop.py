# ---
# id: lc.plus-one.resolve-carry-loop
# title: "Plus One (re-solve: loop from the end with a carry)"
# kind: problem
# topics: [array, math]
# patterns: [simulation]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 66, slug: plus-one}
# complexity: {time: "O(n)", space: "O(1) unless a digit is added"}
# variant_of: lc.plus-one
# drill_type: resolve
# recall: true
# requires: [Mod]
# prompt: Re-solve Plus One from a blank editor, in this style - a carry that starts
#   at 1 and a loop from the last digit: each digit becomes (digit + carry) % 10 and
#   the carry (digit + carry) // 10; a carry still left at the end goes in front.
# notes: The general add-with-carry loop, the same shape as adding two numbers digit
#   by digit. Unlike the early-return version it always walks the whole list.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def plusOne(self, digits: List[int]) -> List[int]:
        # @prefill-end
        # @type-start
        carry = 1
        for i in range(len(digits) - 1, -1, -1):
            total = digits[i] + carry
            digits[i] = total % 10
            carry = total // 10
        if carry:
            return [carry] + digits
        return digits


# @type-end


# @tests
def brute_plus_one(digits):
    return [int(ch) for ch in str(int("".join(map(str, digits))) + 1)]


def test_examples():
    s = Solution()
    assert s.plusOne([5, 6]) == [5, 7]
    assert s.plusOne([1, 9]) == [2, 0]
    assert s.plusOne([3, 9, 9, 8]) == [3, 9, 9, 9]


def test_carries_and_zero():
    s = Solution()
    assert s.plusOne([0]) == [1]
    assert s.plusOne([9, 9]) == [1, 0, 0]
    assert s.plusOne([7, 9, 9]) == [8, 0, 0]
    assert s.plusOne([9, 0, 9]) == [9, 1, 0]


def test_random_against_brute():
    rng = random.Random(661)
    for _ in range(300):
        n = rng.randint(1, 9)
        digits = [rng.choice([9, 9, rng.randint(0, 9)]) for _ in range(n)]
        if digits[0] == 0 and n > 1:
            digits[0] = rng.randint(1, 9)
        expected = brute_plus_one(digits)
        assert Solution().plusOne(digits[:]) == expected
