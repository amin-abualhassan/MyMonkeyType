# ---
# id: pattern.dp.lcs
# title: Longest common subsequence (2-D table)
# kind: pattern
# topics: [dp, string]
# patterns: [dp-2d]
# structures: [string, matrix]
# difficulty: medium
# sources: [core]
# tags: [lcs, edit-distance]
# complexity: {time: "O(m · n)", space: "O(m · n)"}
# prompt: Return the length of the longest sequence of characters that appears, in
#   order but not necessarily contiguously, in both a and b.
# notes: dp[i][j] is the answer for the prefixes a[:i] and b[:j], with an extra row
#   and column of zeros for empty prefixes. Equal last characters extend the
#   diagonal by 1; otherwise drop one of them and keep the larger neighbour.
# ---
import random
from itertools import combinations


# @type-start
def longest_common_subsequence(a: str, b: str) -> int:
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]


# @type-end


# @tests
def is_subsequence(sub, s):
    it = iter(s)
    return all(ch in it for ch in sub)


def brute_force(a, b):
    for size in range(len(a), 0, -1):
        for idx in combinations(range(len(a)), size):
            if is_subsequence([a[i] for i in idx], b):
                return size
    return 0


def test_longest_common_subsequence():
    assert longest_common_subsequence("kitten", "sitting") == 4
    assert longest_common_subsequence("stone", "longest") == 3
    assert longest_common_subsequence("aaaa", "aa") == 2


def test_edges():
    assert longest_common_subsequence("", "abc") == 0
    assert longest_common_subsequence("xyz", "") == 0
    assert longest_common_subsequence("abc", "def") == 0
    assert longest_common_subsequence("same", "same") == 4


def test_matches_brute_force():
    rng = random.Random(59)
    for _ in range(150):
        a = "".join(rng.choice("abc") for _ in range(rng.randint(0, 7)))
        b = "".join(rng.choice("abc") for _ in range(rng.randint(0, 7)))
        assert longest_common_subsequence(a, b) == brute_force(a, b)
