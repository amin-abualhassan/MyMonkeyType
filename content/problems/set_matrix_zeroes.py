# ---
# id: lc.set-matrix-zeroes
# title: Set Matrix Zeroes
# kind: problem
# topics: [array, matrix]
# patterns: [in-place]
# structures: [matrix]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 73, slug: set-matrix-zeroes}
# complexity: {time: "O(m * n)", space: "O(1)"}
# prompt: Wherever a cell of an m x n grid holds 0, its entire row and entire column
#   must become 0. Change the grid in place using only constant extra memory.
# notes: Use the first row and first column as markers for the rest of the grid.
#   Record beforehand whether they held a zero themselves and clear them last, or
#   their markers wipe out everything.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def setZeroes(self, matrix: List[List[int]]) -> None:
        # @prefill-end
        # @type-start
        rows, cols = len(matrix), len(matrix[0])
        first_row_zero = any(matrix[0][c] == 0 for c in range(cols))
        first_col_zero = any(matrix[r][0] == 0 for r in range(rows))
        for r in range(1, rows):
            for c in range(1, cols):
                if matrix[r][c] == 0:
                    matrix[r][0] = 0
                    matrix[0][c] = 0
        for r in range(1, rows):
            for c in range(1, cols):
                if matrix[r][0] == 0 or matrix[0][c] == 0:  # @blank
                    matrix[r][c] = 0
        if first_row_zero:
            for c in range(cols):
                matrix[0][c] = 0
        if first_col_zero:
            for r in range(rows):
                matrix[r][0] = 0


# @type-end


# @tests
def zeroed(grid):
    m = [row[:] for row in grid]
    assert Solution().setZeroes(m) is None
    return m


def brute_set_zeroes(grid):
    zero_rows = {r for r, row in enumerate(grid) for v in row if v == 0}
    zero_cols = {c for row in grid for c, v in enumerate(row) if v == 0}
    return [
        [0 if r in zero_rows or c in zero_cols else v for c, v in enumerate(row)]
        for r, row in enumerate(grid)
    ]


def test_set_zeroes():
    assert zeroed([[1, 2], [3, 4]]) == [[1, 2], [3, 4]]
    assert zeroed([[5, 0, 7], [1, 2, 3], [4, 6, 8]]) == [
        [0, 0, 0],
        [1, 0, 3],
        [4, 0, 8],
    ]
    assert zeroed([[1, 2, 3], [4, 5, 6], [7, 8, 0]]) == [
        [1, 2, 0],
        [4, 5, 0],
        [0, 0, 0],
    ]


def test_first_row_and_column():
    assert zeroed([[0, 2], [3, 4]]) == [[0, 0], [0, 4]]
    assert zeroed([[1, 2, 3], [0, 5, 6]]) == [[0, 2, 3], [0, 0, 0]]
    assert zeroed([[1, 0, 3], [4, 5, 6]]) == [[0, 0, 0], [4, 0, 6]]
    assert zeroed([[0]]) == [[0]]
    assert zeroed([[-3]]) == [[-3]]
    assert zeroed([[1], [0], [2]]) == [[0], [0], [0]]


def test_random_against_brute():
    rng = random.Random(73)
    for _ in range(300):
        rows, cols = rng.randint(1, 5), rng.randint(1, 5)
        grid = [
            [rng.choice([0, 1, 2, -1, 5, 9]) for _ in range(cols)] for _ in range(rows)
        ]
        assert zeroed(grid) == brute_set_zeroes(grid)
