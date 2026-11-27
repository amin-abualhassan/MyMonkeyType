# ---
# id: lc.reverse-bits
# title: Reverse Bits
# kind: problem
# topics: [bit]
# patterns: [bit-manip]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 190, slug: reverse-bits}
# complexity: {time: "O(1) (32 rounds)", space: "O(1)"}
# prompt: Read a number as an unsigned 32-bit value and mirror its bits: bit 0 swaps
#   with bit 31, bit 1 with bit 30, and so on. Return the resulting value.
# notes: Run exactly 32 rounds: shift res left, append n's lowest bit, shift n
#   right. Stopping as soon as n is 0 would lose the trailing zeros.
# ---
import random


# @prefill-start
class Solution:
    def reverseBits(self, n: int) -> int:
        # @prefill-end
        # @type-start
        res = 0
        for _ in range(32):
            res = (res << 1) | (n & 1)  # @blank
            n >>= 1
        return res


# @type-end


# @tests
def brute_reverse_bits(n):
    return int(format(n, "032b")[::-1], 2)


def test_reverse_bits():
    s = Solution()
    assert s.reverseBits(0) == 0
    assert s.reverseBits(1) == 2**31
    assert s.reverseBits(2**31) == 1
    assert s.reverseBits(0b110) == 0b011 << 29


def test_all_ones_and_palindromes():
    s = Solution()
    assert s.reverseBits(2**32 - 1) == 2**32 - 1
    assert s.reverseBits(0x80000001) == 0x80000001
    assert s.reverseBits(0x0000FFFF) == 0xFFFF0000
    assert s.reverseBits(s.reverseBits(123456789)) == 123456789


def test_random_against_brute():
    rng = random.Random(190)
    for _ in range(500):
        n = rng.getrandbits(32)
        assert Solution().reverseBits(n) == brute_reverse_bits(n)
