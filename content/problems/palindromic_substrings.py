# ---
# id: lc.palindromic-substrings
# title: Palindromic Substrings
# kind: problem
# topics: [string, dp]
# patterns: [interval-dp, dp-2d]
# structures: [string, matrix]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 647, slug: palindromic-substrings}
# related: [lc.longest-palindromic-substring]
# complexity: {time: "O(n^2)", space: "O(n^2)"}
# prompt: Count the contiguous pieces of s that read the same forwards and backwards.
#   Pieces at different positions count separately, even when their text is equal.
# notes: dp[i][j] says whether s[i..j] is a palindrome: the ends match and the inside
#   is one (or is shorter than 2). Fill i from the end so dp[i + 1][j - 1] is ready.
#   Expanding around centres gives the same count in O(1) space.
# ---
import random


# @prefill-start
class Solution:
    def countSubstrings(self, s: str) -> int:
        # @prefill-end
        # @type-start
        n = len(s)
        dp = [[False] * n for _ in range(n)]
        res = 0
        for i in range(n - 1, -1, -1):
            for j in range(i, n):
                if s[i] == s[j] and (j - i < 2 or dp[i + 1][j - 1]):  # @blank
                    dp[i][j] = True
                    res += 1
        return res


# @type-end


# @tests
def brute_count(s):
    total = 0
    for i in range(len(s)):
        for j in range(i + 1, len(s) + 1):
            if s[i:j] == s[i:j][::-1]:
                total += 1
    return total


def test_examples():
    sol = Solution()
    assert sol.countSubstrings("abba") == 6
    assert sol.countSubstrings("aba") == 4
    assert sol.countSubstrings("abcba") == 7
    assert sol.countSubstrings("xyz") == 3


def test_edges():
    sol = Solution()
    assert sol.countSubstrings("") == 0
    assert sol.countSubstrings("q") == 1
    assert sol.countSubstrings("qq") == 3
    assert sol.countSubstrings("aaaa") == 10


def test_random_against_brute():
    sol = Solution()
    rng = random.Random(647)
    for _ in range(300):
        s = "".join(rng.choice("ab") for _ in range(rng.randint(0, 12)))
        assert sol.countSubstrings(s) == brute_count(s)
