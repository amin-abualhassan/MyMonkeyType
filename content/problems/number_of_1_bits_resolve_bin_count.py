# ---
# id: lc.number-of-1-bits.resolve-bin-count
# title: "Number of 1 Bits (re-solve: count the 1s in bin(n))"
# kind: problem
# topics: [bit, string]
# patterns: [bit-manip]
# difficulty: easy
# sources: [neetcode-150, blind-75]
# leetcode: {id: 191, slug: number-of-1-bits}
# complexity: {time: "O(log n)", space: "O(log n)"}
# variant_of: lc.number-of-1-bits
# drill_type: resolve
# recall: true
# requires: [bin]
# prompt: Re-solve Number of 1 Bits from a blank editor, in this style - one line that
#   counts the "1" characters in the binary string bin(n).
# notes: bin(n) starts with "0b", which holds no 1, so counting is safe. n.bit_count()
#   (3.10+) skips the string; both skip the bit trick an interviewer may ask for.
# ---
import random


# @prefill-start
class Solution:
    def hammingWeight(self, n: int) -> int:
        # @prefill-end
        # @type-start
        return bin(n).count("1")


# @type-end


# @tests
def brute_weight(n):
    ones = 0
    while n:
        ones += n & 1
        n >>= 1
    return ones


def test_small_values():
    s = Solution()
    assert s.hammingWeight(0) == 0
    assert s.hammingWeight(1) == 1
    assert s.hammingWeight(10) == 2
    assert s.hammingWeight(127) == 7


def test_wide_values():
    s = Solution()
    assert s.hammingWeight(2**31) == 1
    assert s.hammingWeight(2**32 - 2) == 31
    assert s.hammingWeight(0xAAAAAAAA) == 16


def test_random_against_brute():
    rng = random.Random(1912)
    for _ in range(400):
        n = rng.getrandbits(rng.randint(1, 32))
        assert Solution().hammingWeight(n) == brute_weight(n)
