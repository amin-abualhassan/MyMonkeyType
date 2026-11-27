# ---
# id: lc.unique-paths
# title: Unique Paths
# kind: problem
# topics: [dp, grid, combinatorics]
# patterns: [dp-2d]
# structures: [grid, array]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 62, slug: unique-paths}
# related: [pattern.dp.grid-min-path-sum]
# complexity: {time: "O(m * n)", space: "O(n)"}
# prompt: A robot starts in the top-left cell of an m-row, n-column grid and can only
#   step right or down. Count the different routes that bring it to the bottom-right
#   cell.
# notes: Paths into a cell = paths into the cell above + paths into the cell to the
#   left. Keep one row: row[c] still holds the value from above when you add row[c - 1]
#   (the left neighbour, already updated). The closed form is comb(m + n - 2, m - 1).
# ---
import random
from math import comb


# @prefill-start
class Solution:
    def uniquePaths(self, m: int, n: int) -> int:
        # @prefill-end
        # @type-start
        row = [1] * n
        for _ in range(m - 1):
            for c in range(1, n):
                row[c] += row[c - 1]  # @blank
        return row[-1]


# @type-end


# @tests
def brute_paths(m, n, r=0, c=0):
    if r == m - 1 and c == n - 1:
        return 1
    total = 0
    if r + 1 < m:
        total += brute_paths(m, n, r + 1, c)
    if c + 1 < n:
        total += brute_paths(m, n, r, c + 1)
    return total


def test_examples():
    s = Solution()
    assert s.uniquePaths(2, 2) == 2
    assert s.uniquePaths(3, 4) == 10
    assert s.uniquePaths(4, 3) == 10
    assert s.uniquePaths(10, 10) == 48620


def test_edges():
    s = Solution()
    assert s.uniquePaths(1, 1) == 1
    assert s.uniquePaths(1, 7) == 1
    assert s.uniquePaths(7, 1) == 1
    assert s.uniquePaths(20, 15) == comb(33, 14)


def test_random_against_brute():
    s = Solution()
    rng = random.Random(62)
    for _ in range(200):
        m, n = rng.randint(1, 6), rng.randint(1, 6)
        assert s.uniquePaths(m, n) == brute_paths(m, n)
