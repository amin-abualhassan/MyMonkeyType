# ---
# id: lc.distinct-subsequences
# title: Distinct Subsequences
# kind: problem
# topics: [dp, string]
# patterns: [dp-2d, dp-on-subsequences]
# structures: [string, matrix]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 115, slug: distinct-subsequences}
# related: [lc.longest-common-subsequence, lc.edit-distance]
# complexity: {time: "O(m * n)", space: "O(m * n)"}
# prompt: Count the ways to delete characters from s (possibly none) so that what is
#   left is exactly t. Two ways are different when they keep a different set of
#   positions of s.
# notes: dp[i][j] counts copies of t[:j] inside s[:i]; an empty t fits once, so
#   column 0 is all 1. s[i - 1] can always be skipped (dp[i - 1][j]), and when it
#   equals t[j - 1] it can also be matched (add dp[i - 1][j - 1]).
# ---
import random
from itertools import combinations


# @prefill-start
class Solution:
    def numDistinct(self, s: str, t: str) -> int:
        # @prefill-end
        # @type-start
        m, n = len(s), len(t)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(m + 1):
            dp[i][0] = 1
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                dp[i][j] = dp[i - 1][j]  # @blank
                if s[i - 1] == t[j - 1]:
                    dp[i][j] += dp[i - 1][j - 1]  # @blank
        return dp[m][n]


# @type-end


# @tests
def brute_distinct(s, t):
    return sum(
        1
        for keep in combinations(range(len(s)), len(t))
        if "".join(s[i] for i in keep) == t
    )


def test_examples():
    sol = Solution()
    assert sol.numDistinct("abab", "ab") == 3
    assert sol.numDistinct("xyzxyz", "xyz") == 4
    assert sol.numDistinct("aaa", "aa") == 3
    assert sol.numDistinct("aaa", "a") == 3


def test_edges():
    sol = Solution()
    assert sol.numDistinct("abc", "") == 1
    assert sol.numDistinct("", "a") == 0
    assert sol.numDistinct("abc", "abcd") == 0
    assert sol.numDistinct("abc", "cb") == 0
    assert sol.numDistinct("same", "same") == 1


def test_random_against_brute():
    sol = Solution()
    rng = random.Random(115)
    for _ in range(300):
        s = "".join(rng.choice("ab") for _ in range(rng.randint(0, 10)))
        t = "".join(rng.choice("ab") for _ in range(rng.randint(0, 4)))
        assert sol.numDistinct(s, t) == brute_distinct(s, t)
