# ---
# id: lc.decode-ways
# title: Decode Ways
# kind: problem
# topics: [dp, string]
# patterns: [dp-1d]
# structures: [string]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 91, slug: decode-ways}
# related: [lc.climbing-stairs]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: A message used the code A=1, B=2, ..., Z=26 and the numbers were written
#   back to back as one string of digits. Count how many ways the digits can be cut
#   into valid codes. A piece with a leading zero, such as 05, is not a valid code.
# notes: dp[i] counts decodings of the first i digits, dp[0] = 1. The last piece is
#   one digit (not "0") or two digits between "10" and "26"; like climbing stairs,
#   but each step has a condition. A "0" that can't join the digit before it kills
#   every decoding.
# ---
import random


# @prefill-start
class Solution:
    def numDecodings(self, s: str) -> int:
        # @prefill-end
        # @type-start
        n = len(s)
        dp = [0] * (n + 1)
        dp[0] = 1
        for i in range(1, n + 1):
            if s[i - 1] != "0":  # @blank
                dp[i] += dp[i - 1]
            if i >= 2 and "10" <= s[i - 2 : i] <= "26":  # @blank
                dp[i] += dp[i - 2]
        return dp[n]


# @type-end


# @tests
CODES = {str(k) for k in range(1, 27)}


def brute_decode(s):
    if not s:
        return 1
    total = 0
    for size in (1, 2):
        if len(s) >= size and s[:size] in CODES:
            total += brute_decode(s[size:])
    return total


def test_examples():
    sol = Solution()
    assert sol.numDecodings("2611") == 4
    assert sol.numDecodings("1111") == 5
    assert sol.numDecodings("1201") == 1
    assert sol.numDecodings("2101") == 1


def test_zeros_and_edges():
    sol = Solution()
    assert sol.numDecodings("0") == 0
    assert sol.numDecodings("7") == 1
    assert sol.numDecodings("10") == 1
    assert sol.numDecodings("27") == 1
    assert sol.numDecodings("100") == 0
    assert sol.numDecodings("301") == 0


def test_random_against_brute():
    sol = Solution()
    rng = random.Random(91)
    for _ in range(300):
        s = "".join(rng.choice("0112223456789") for _ in range(rng.randint(1, 10)))
        assert sol.numDecodings(s) == brute_decode(s)
