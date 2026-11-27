# ---
# id: lc.add-binary
# title: Add Binary
# kind: problem
# topics: [string, math, bit]
# patterns: [two-pointers, simulation]
# structures: [string]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 67, slug: add-binary}
# complexity: {time: "O(m + n)", space: "O(m + n)"}
# prompt: Two binary numbers arrive as strings of '0' and '1' characters, with no
#   leading zeros except for "0" itself. Return their sum as a binary string, adding
#   digit by digit rather than converting whole strings with int().
# notes: Walk both strings from the right with a carry and keep going while either
#   string has digits left or the carry is 1. Collect bits in a list and reverse it
#   once at the end.
# ---
import random


# @prefill-start
class Solution:
    def addBinary(self, a: str, b: str) -> str:
        # @prefill-end
        # @type-start
        res = []
        i, j = len(a) - 1, len(b) - 1
        carry = 0
        while i >= 0 or j >= 0 or carry:  # @blank
            total = carry
            if i >= 0:
                total += int(a[i])
                i -= 1
            if j >= 0:
                total += int(b[j])
                j -= 1
            res.append(str(total % 2))
            carry = total // 2
        return "".join(reversed(res))


# @type-end


# @tests
def brute_add_binary(a, b):
    return bin(int(a, 2) + int(b, 2))[2:]


def random_binary(rng):
    if rng.random() < 0.1:
        return "0"
    return "1" + "".join(rng.choice("011") for _ in range(rng.randint(0, 12)))


def test_add_binary():
    s = Solution()
    assert s.addBinary("101", "10") == "111"
    assert s.addBinary("110", "11") == "1001"
    assert s.addBinary("1", "1") == "10"


def test_zero_and_carries():
    s = Solution()
    assert s.addBinary("0", "0") == "0"
    assert s.addBinary("0", "1011") == "1011"
    assert s.addBinary("1111", "1") == "10000"
    assert s.addBinary("1", "111111") == "1000000"
    assert s.addBinary("1010", "1010") == "10100"


def test_random_against_brute():
    rng = random.Random(67)
    for _ in range(400):
        a, b = random_binary(rng), random_binary(rng)
        assert Solution().addBinary(a, b) == brute_add_binary(a, b)
