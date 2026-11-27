# ---
# id: lc.sum-of-two-integers
# title: Sum of Two Integers
# kind: problem
# topics: [bit, math]
# patterns: [bit-manip]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 371, slug: sum-of-two-integers}
# complexity: {time: "O(1) (at most 32 rounds)", space: "O(1)"}
# prompt: Add two signed integers whose sum fits in 32 bits without using the plus
#   or minus operators. Negative inputs have to work as well.
# notes: a ^ b adds without carries and (a & b) << 1 is the carry; repeat until the
#   carry is 0. Python ints never overflow, so mask each step to 32 bits and turn a
#   result above 0x7FFFFFFF back into a negative with ~(a ^ mask).
# blanks: ["((a & b) << 1) & mask", "~(a ^ mask)"]
# ---
import random


# @prefill-start
class Solution:
    def getSum(self, a: int, b: int) -> int:
        # @prefill-end
        # @type-start
        mask = 0xFFFFFFFF
        max_int = 0x7FFFFFFF
        while b != 0:
            a, b = (a ^ b) & mask, ((a & b) << 1) & mask
        return a if a <= max_int else ~(a ^ mask)


# @type-end


# @tests
def brute_sum(a, b):
    return a + b


def test_get_sum():
    s = Solution()
    assert s.getSum(2, 3) == 5
    assert s.getSum(0, 0) == 0
    assert s.getSum(-1, 1) == 0
    assert s.getSum(-6, -9) == -15
    assert s.getSum(12, -20) == -8


def test_32_bit_bounds():
    s = Solution()
    assert s.getSum(2**31 - 2, 1) == 2**31 - 1
    assert s.getSum(-(2**31) + 1, -1) == -(2**31)
    assert s.getSum(-(2**31), 0) == -(2**31)
    assert s.getSum(0, -(2**31)) == -(2**31)
    assert s.getSum(2**31 - 1, -(2**31)) == -1
    assert s.getSum(-1000, 1000) == 0


def test_random_against_brute():
    rng = random.Random(371)
    for _ in range(500):
        if rng.random() < 0.5:
            a, b = rng.randint(-1000, 1000), rng.randint(-1000, 1000)
        else:
            a = rng.randint(-(2**31), 2**31 - 1)
            b = rng.randint(max(-(2**31) - a, -(2**31)), min(2**31 - 1 - a, 2**31 - 1))
        assert Solution().getSum(a, b) == brute_sum(a, b)
