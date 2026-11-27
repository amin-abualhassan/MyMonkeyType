# ---
# id: lc.number-of-1-bits
# title: Number of 1 Bits
# kind: problem
# topics: [bit]
# patterns: [bit-manip]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 191, slug: number-of-1-bits}
# complexity: {time: "O(k) for k set bits", space: "O(1)"}
# prompt: Count how many bits are 1 in the binary form of a non-negative integer
#   (also called its Hamming weight), using bit operations.
# notes: n & (n - 1) clears the lowest set bit, so the loop runs once per 1 bit
#   (Kernighan's trick). bin(n).count("1") is the quick check, not the answer here.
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
    return bin(n).count("1")


def test_hamming_weight():
    s = Solution()
    assert s.hammingWeight(0) == 0
    assert s.hammingWeight(1) == 1
    assert s.hammingWeight(12) == 2
    assert s.hammingWeight(255) == 8


def test_32_bit_bounds():
    s = Solution()
    assert s.hammingWeight(2**31 - 1) == 31
    assert s.hammingWeight(2**31) == 1
    assert s.hammingWeight(2**32 - 1) == 32
    assert s.hammingWeight(0b1010_0000_0000_0000_0000_0000_0000_0101) == 4


def test_random_against_brute():
    rng = random.Random(191)
    for _ in range(500):
        n = rng.getrandbits(rng.randint(1, 32))
        assert Solution().hammingWeight(n) == brute_weight(n)
