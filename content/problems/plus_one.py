# ---
# id: lc.plus-one
# title: Plus One
# kind: problem
# topics: [array, math]
# patterns: [simulation]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 66, slug: plus-one}
# complexity: {time: "O(n)", space: "O(1) unless a digit is added"}
# prompt: A non-negative integer is stored as a list of its decimal digits, most
#   significant first, with no leading zeros. Add one to it and return the digit
#   list of the result.
# notes: Walk from the last digit. A digit below 9 goes up by one and you are done;
#   a 9 turns into 0 and carries. If every digit was 9, put a 1 in front.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def plusOne(self, digits: List[int]) -> List[int]:
        # @prefill-end
        # @type-start
        for i in range(len(digits) - 1, -1, -1):
            if digits[i] < 9:
                digits[i] += 1
                return digits
            digits[i] = 0
        return [1] + digits  # @blank


# @type-end


# @tests
def brute_plus_one(digits):
    return [int(ch) for ch in str(int("".join(map(str, digits))) + 1)]


def test_plus_one():
    s = Solution()
    assert s.plusOne([4, 0, 7]) == [4, 0, 8]
    assert s.plusOne([2, 9, 9]) == [3, 0, 0]
    assert s.plusOne([8, 9]) == [9, 0]


def test_carries_and_zero():
    s = Solution()
    assert s.plusOne([0]) == [1]
    assert s.plusOne([9]) == [1, 0]
    assert s.plusOne([9, 9, 9, 9]) == [1, 0, 0, 0, 0]
    assert s.plusOne([1, 0, 9, 0, 9]) == [1, 0, 9, 1, 0]


def test_random_against_brute():
    rng = random.Random(66)
    for _ in range(400):
        n = rng.randint(1, 9)
        digits = [rng.choice([9, 9, 9, rng.randint(0, 9)]) for _ in range(n)]
        if digits[0] == 0 and n > 1:
            digits[0] = rng.randint(1, 9)
        expected = brute_plus_one(digits)
        assert Solution().plusOne(digits[:]) == expected
