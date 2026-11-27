# ---
# id: lc.counting-bits
# title: Counting Bits
# kind: problem
# topics: [bit, dp]
# patterns: [dp-1d, bit-manip]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 338, slug: counting-bits}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: For every integer i from 0 up to and including n, count the 1 bits in its
#   binary form. Return the n + 1 counts as a list, in O(n) time overall.
# notes: i >> 1 is smaller than i, so its count is already known; i has those same
#   bits plus its own lowest bit, giving dp[i] = dp[i >> 1] + (i & 1).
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
    return [bin(i).count("1") for i in range(n + 1)]


def test_count_bits():
    s = Solution()
    assert s.countBits(0) == [0]
    assert s.countBits(1) == [0, 1]
    assert s.countBits(6) == [0, 1, 1, 2, 1, 2, 2]


def test_powers_of_two():
    res = Solution().countBits(1024)
    assert len(res) == 1025
    assert all(res[2**k] == 1 for k in range(11))
    assert all(res[2**k - 1] == k for k in range(11))


def test_random_against_brute():
    rng = random.Random(338)
    for _ in range(250):
        n = rng.randint(0, 300)
        assert Solution().countBits(n) == brute_count_bits(n)
