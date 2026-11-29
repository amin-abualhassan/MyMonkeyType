# ---
# id: lc.counting-bits.resolve-clear-bit-dp
# title: "Counting Bits (re-solve: dp with i & (i - 1))"
# kind: problem
# topics: [bit, dp]
# patterns: [dp-1d, bit-manip]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 338, slug: counting-bits}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.counting-bits
# drill_type: resolve
# recall: true
# requires: [BitAnd]
# forbids: [RShift]
# prompt: Re-solve Counting Bits from a blank editor, in this style - dp over i, where
#   i & (i - 1) is i with its lowest set bit cleared, so it has one 1 bit fewer.
# notes: dp[i] = dp[i & (i - 1)] + 1, and i & (i - 1) < i for i >= 1, so it is already
#   filled. Same O(n) as the i >> 1 form, with no parity term to remember.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def countBits(self, n: int) -> List[int]:
        # @prefill-end
        # @type-start
        dp = [0] * (n + 1)
        for i in range(1, n + 1):
            dp[i] = dp[i & (i - 1)] + 1  # @blank
        return dp


# @type-end


# @tests
def brute_count_bits(n):
    return [sum((i >> b) & 1 for b in range(i.bit_length())) for i in range(n + 1)]


def test_small_n():
    s = Solution()
    assert s.countBits(0) == [0]
    assert s.countBits(1) == [0, 1]
    assert s.countBits(7) == [0, 1, 1, 2, 1, 2, 2, 3]


def test_powers_and_neighbours():
    res = Solution().countBits(1025)
    assert res[1024] == 1
    assert res[1023] == 10
    assert res[1025] == 2


def test_random_against_brute():
    rng = random.Random(3382)
    for _ in range(200):
        n = rng.randint(0, 200)
        assert Solution().countBits(n) == brute_count_bits(n)
