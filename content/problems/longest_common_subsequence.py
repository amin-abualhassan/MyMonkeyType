# ---
# id: lc.longest-common-subsequence
# title: Longest Common Subsequence
# kind: problem
# topics: [dp, string]
# patterns: [dp-2d, dp-on-subsequences]
# structures: [string, matrix]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 1143, slug: longest-common-subsequence}
# related: [pattern.dp.lcs, lc.edit-distance]
# complexity: {time: "O(m * n)", space: "O(m * n)"}
# prompt: Delete characters from text1 and from text2 (keeping the rest in order) so
#   that both become the same string. Return the length of the longest string you
#   can reach this way, which is 0 when they share no character.
# notes: dp[i][j] is the answer for text1[:i] and text2[:j], with a row and a column
#   of zeros for the empty prefixes. Equal last characters extend the diagonal by 1;
#   otherwise drop one of them and keep the larger neighbour.
# ---
import random
from itertools import combinations


# @prefill-start
class Solution:
    def longestCommonSubsequence(self, text1: str, text2: str) -> int:
        # @prefill-end
        # @type-start
        m, n = len(text1), len(text2)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if text1[i - 1] == text2[j - 1]:
                    dp[i][j] = dp[i - 1][j - 1] + 1  # @blank
                else:
                    dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])  # @blank
        return dp[m][n]


# @type-end


# @tests
def is_subsequence(small, big):
    it = iter(big)
    return all(ch in it for ch in small)


def brute_lcs(a, b):
    for size in range(len(a), 0, -1):
        for picked in combinations(a, size):
            if is_subsequence(picked, b):
                return size
    return 0


def test_examples():
    s = Solution()
    assert s.longestCommonSubsequence("axbycz", "abc") == 3
    assert s.longestCommonSubsequence("stone", "longest") == 3
    assert s.longestCommonSubsequence("aab", "aba") == 2
    assert s.longestCommonSubsequence("abcd", "dcba") == 1


def test_edges():
    s = Solution()
    assert s.longestCommonSubsequence("", "abc") == 0
    assert s.longestCommonSubsequence("abc", "") == 0
    assert s.longestCommonSubsequence("abc", "xyz") == 0
    assert s.longestCommonSubsequence("same", "same") == 4


def test_random_against_brute():
    s = Solution()
    rng = random.Random(1143)
    for _ in range(300):
        a = "".join(rng.choice("abc") for _ in range(rng.randint(0, 7)))
        b = "".join(rng.choice("abc") for _ in range(rng.randint(0, 7)))
        assert s.longestCommonSubsequence(a, b) == brute_lcs(a, b)
