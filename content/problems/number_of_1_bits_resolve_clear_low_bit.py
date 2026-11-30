# ---
# id: lc.number-of-1-bits.resolve-clear-low-bit
# title: "Number of 1 Bits (re-solve: clear the lowest set bit)"
# kind: problem
# topics: [bit]
# patterns: [bit-manip]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 191, slug: number-of-1-bits}
# complexity: {time: "O(k) for k set bits", space: "O(1)"}
# variant_of: lc.number-of-1-bits
# drill_type: resolve
# recall: true
# requires: [BitAnd]
# prompt: Re-solve Number of 1 Bits from a blank editor, in this style - a loop that
#   clears the lowest set bit with n &= n - 1 and counts the rounds until n is 0.
# notes: n - 1 flips the lowest 1 and the zeros below it, so the & removes exactly that
#   bit; the loop runs once per 1 bit rather than once per bit position.
# ---
import random


# @prefill-start
class Solution:
    def hammingWeight(self, n: int) -> int:
        # @prefill-end
        # @type-start
        res = 0
        while n:
            n &= n - 1  # @blank
            res += 1
        return res


# @type-end


# @tests
def brute_weight(n):
    ones = 0
    for b in range(32):
        ones += (n >> b) & 1
    return ones


def test_small_values():
    s = Solution()
    assert s.hammingWeight(0) == 0
    assert s.hammingWeight(8) == 1
    assert s.hammingWeight(7) == 3
    assert s.hammingWeight(0b10110) == 3


def test_wide_values():
    s = Solution()
    assert s.hammingWeight(2**32 - 1) == 32
    assert s.hammingWeight(2**31 + 1) == 2
    assert s.hammingWeight(0xF0F0F0F0) == 16


def test_random_against_brute():
    rng = random.Random(1911)
    for _ in range(400):
        n = rng.getrandbits(32)
        assert Solution().hammingWeight(n) == brute_weight(n)
