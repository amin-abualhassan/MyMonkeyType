# ---
# id: lc.plus-one.resolve-int-round-trip
# title: "Plus One (re-solve: convert to an int and back)"
# kind: problem
# topics: [array, math, strings-builtin]
# structures: [array, string]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 66, slug: plus-one}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.plus-one
# drill_type: resolve
# recall: true
# requires: [int]
# prompt: Re-solve Plus One from a blank editor, in this style - join the digits into
#   a string, turn it into an int and add 1, then turn the result back into a list of
#   int digits.
# notes: Shortest to write, but it leans on Python's big integers (other languages
#   overflow, and Python refuses over 4300 digits); interviewers expect the digit loop.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def plusOne(self, digits: List[int]) -> List[int]:
        # @prefill-end
        # @type-start
        num = int("".join(map(str, digits))) + 1
        return [int(ch) for ch in str(num)]


# @type-end


# @tests
def brute_plus_one(digits):
    value = 0
    for d in digits:
        value = value * 10 + d
    value += 1
    res = []
    while value:
        res.append(value % 10)
        value //= 10
    return res[::-1]


def test_examples():
    s = Solution()
    assert s.plusOne([2, 4]) == [2, 5]
    assert s.plusOne([6, 9, 9]) == [7, 0, 0]
    assert s.plusOne([1, 0, 0, 0]) == [1, 0, 0, 1]


def test_carries_and_zero():
    s = Solution()
    assert s.plusOne([0]) == [1]
    assert s.plusOne([9]) == [1, 0]
    assert s.plusOne([9, 9, 9]) == [1, 0, 0, 0]
    assert s.plusOne([8, 0, 9]) == [8, 1, 0]


def test_random_against_brute():
    rng = random.Random(662)
    for _ in range(300):
        n = rng.randint(1, 12)
        digits = [rng.choice([9, 9, rng.randint(0, 9)]) for _ in range(n)]
        if digits[0] == 0 and n > 1:
            digits[0] = rng.randint(1, 9)
        assert Solution().plusOne(digits) == brute_plus_one(digits)
