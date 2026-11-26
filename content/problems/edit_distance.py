# ---
# id: lc.edit-distance
# title: Edit Distance
# kind: problem
# topics: [dp, string]
# patterns: [dp-2d]
# structures: [matrix]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 72, slug: edit-distance}
# complexity: {time: "O(m * n)", space: "O(m * n)"}
# prompt: One edit inserts, deletes or replaces a single character. Return the
#   smallest number of edits that turns word1 into word2.
# notes: dp[i][j] = edits to turn the first i chars of word1 into the first j of
#   word2. Row 0 and column 0 are i and j (pure inserts or deletes); equal chars copy
#   the diagonal, otherwise 1 + min(delete, insert, replace).
# ---


# @prefill-start
class Solution:
    def minDistance(self, word1: str, word2: str) -> int:
        # @prefill-end
        # @type-start
        m, n = len(word1), len(word2)
        dp = [[0] * (n + 1) for _ in range(m + 1)]
        for i in range(m + 1):
            dp[i][0] = i
        for j in range(n + 1):
            dp[0][j] = j
        for i in range(1, m + 1):
            for j in range(1, n + 1):
                if word1[i - 1] == word2[j - 1]:
                    dp[i][j] = dp[i - 1][j - 1]
                else:
                    dp[i][j] = 1 + min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
        return dp[m][n]


# @type-end


# @tests
def test_edit_distance():
    s = Solution()
    assert s.minDistance("kitten", "sitting") == 3
    assert s.minDistance("sunday", "saturday") == 3
    assert s.minDistance("abc", "acb") == 2
    assert s.minDistance("flaw", "lawn") == 2


def test_edges():
    s = Solution()
    assert s.minDistance("", "") == 0
    assert s.minDistance("", "abc") == 3
    assert s.minDistance("abcd", "") == 4
    assert s.minDistance("same", "same") == 0
    assert s.minDistance("a", "b") == 1


def test_symmetric():
    s = Solution()
    pairs = [("intent", "tent"), ("abc", "yabd"), ("xx", "x")]
    for a, b in pairs:
        assert s.minDistance(a, b) == s.minDistance(b, a)
