# ---
# id: lc.counting-bits.resolve-shift-dp
# title: "Counting Bits (re-solve: dp with i >> 1)"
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
# requires: [RShift]
# prompt: Re-solve Counting Bits from a blank editor, in this style - dp over i, where
#   i has the bits of i >> 1 plus its own lowest bit.
# notes: dp[i] = dp[i >> 1] + (i & 1); the parentheses matter, since + binds tighter
#   than &. O(n) time, and the output list is the only extra space.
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
            dp[i] = dp[i >> 1] + (i & 1)  # @blank
        return dp


# @type-end


# @tests
def brute_count_bits(n):
    res = []
    for i in range(n + 1):
        ones = 0
        while i:
            ones += i % 2
            i //= 2
        res.append(ones)
    return res


def test_small_n():
    s = Solution()
    assert s.countBits(0) == [0]
    assert s.countBits(2) == [0, 1, 1]
    assert s.countBits(8) == [0, 1, 1, 2, 1, 2, 2, 3, 1]


def test_all_ones_numbers():
    res = Solution().countBits(511)
    assert res[511] == 9
    assert res[255] == 8
    assert res[256] == 1


def test_random_against_brute():
    rng = random.Random(3381)
    for _ in range(200):
        n = rng.randint(0, 200)
        assert Solution().countBits(n) == brute_count_bits(n)
