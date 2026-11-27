# ---
# id: lc.rotate-image
# title: Rotate Image
# kind: problem
# topics: [array, matrix]
# patterns: [in-place]
# structures: [matrix]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 48, slug: rotate-image}
# complexity: {time: "O(n^2)", space: "O(1)"}
# prompt: Turn an n x n grid of numbers a quarter turn clockwise. Change the grid
#   itself instead of building a new one.
# notes: Transpose (swap across the main diagonal, only for c > r), then reverse
#   every row. Letting c run over the whole row swaps each pair twice and undoes it.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def rotate(self, matrix: List[List[int]]) -> None:
        # @prefill-end
        # @type-start
        n = len(matrix)
        for r in range(n):
            for c in range(r + 1, n):
                matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]  # @blank
        for row in matrix:
            row.reverse()


# @type-end


# @tests
def rotated(grid):
    m = [row[:] for row in grid]
    assert Solution().rotate(m) is None
    return m


def brute_rotate(grid):
    n = len(grid)
    return [[grid[n - 1 - c][r] for c in range(n)] for r in range(n)]


def test_rotate():
    assert rotated([[7]]) == [[7]]
    assert rotated([[1, 2], [3, 4]]) == [[3, 1], [4, 2]]
    grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
    assert rotated(grid) == [[7, 4, 1], [8, 5, 2], [9, 6, 3]]
    assert grid == [[1, 2, 3], [4, 5, 6], [7, 8, 9]]


def test_four_turns_and_negatives():
    grid = [[-1, 0, 5, 2], [3, -4, 6, 0], [9, 8, -7, 1], [0, 0, 2, -3]]
    m = grid
    for _ in range(4):
        m = rotated(m)
    assert m == grid
    assert rotated(rotated(grid)) == [row[::-1] for row in grid[::-1]]


def test_random_against_brute():
    rng = random.Random(48)
    for _ in range(300):
        n = rng.randint(1, 6)
        grid = [[rng.randint(-50, 50) for _ in range(n)] for _ in range(n)]
        assert rotated(grid) == brute_rotate(grid)
