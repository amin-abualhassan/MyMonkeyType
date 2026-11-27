# ---
# id: lc.longest-increasing-path-in-a-matrix
# title: Longest Increasing Path in a Matrix
# kind: problem
# topics: [dp, grid, graph]
# patterns: [memoization, dfs]
# structures: [matrix, grid]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 329, slug: longest-increasing-path-in-a-matrix}
# related: [pattern.dp.memo-dfs]
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: From any cell of an integer matrix you may step up, down, left or right,
#   but only onto a strictly larger value. Return the number of cells on the longest
#   such walk.
# notes: Strictly increasing steps can never cycle, so no visited set is needed:
#   dfs(r, c) = 1 + the best dfs of a larger neighbour, cached per cell. Start it
#   from every cell and take the maximum.
# ---
import random
from functools import cache
from typing import List


# @prefill-start
class Solution:
    def longestIncreasingPath(self, matrix: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        rows, cols = len(matrix), len(matrix[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

        @cache
        def dfs(r: int, c: int) -> int:
            best = 1
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and matrix[nr][nc] > matrix[r][c]:
                    best = max(best, 1 + dfs(nr, nc))  # @blank
            return best

        return max(dfs(r, c) for r in range(rows) for c in range(cols))


# @type-end


# @tests
def brute_longest_path(matrix):
    rows, cols = len(matrix), len(matrix[0])
    length = [[1] * cols for _ in range(rows)]
    for _ in range(rows * cols):
        for r in range(rows):
            for c in range(cols):
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < rows and 0 <= nc < cols:
                        if matrix[nr][nc] > matrix[r][c]:
                            length[nr][nc] = max(length[nr][nc], length[r][c] + 1)
    return max(max(row) for row in length)


def test_examples():
    s = Solution()
    assert s.longestIncreasingPath([[1, 2], [4, 3]]) == 4
    assert s.longestIncreasingPath([[5, 4, 3], [6, 1, 2], [7, 8, 9]]) == 9
    assert s.longestIncreasingPath([[3, 1], [2, 0]]) == 3
    assert s.longestIncreasingPath([[1, 2, 3]]) == 3


def test_edges():
    s = Solution()
    assert s.longestIncreasingPath([[7]]) == 1
    assert s.longestIncreasingPath([[1, 1], [1, 1]]) == 1
    assert s.longestIncreasingPath([[4], [2], [3]]) == 2
    assert s.longestIncreasingPath([[1, 2, 1], [2, 1, 2]]) == 2


def test_random_against_brute():
    s = Solution()
    rng = random.Random(329)
    for _ in range(200):
        rows, cols = rng.randint(1, 4), rng.randint(1, 4)
        matrix = [[rng.randint(0, 6) for _ in range(cols)] for _ in range(rows)]
        assert s.longestIncreasingPath(matrix) == brute_longest_path(matrix)
