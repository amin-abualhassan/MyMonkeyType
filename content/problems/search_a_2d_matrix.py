# ---
# id: lc.search-a-2d-matrix
# title: Search a 2D Matrix
# kind: problem
# topics: [matrix, searching]
# patterns: [binary-search]
# structures: [matrix]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 74, slug: search-a-2d-matrix}
# related: [lc.binary-search]
# complexity: {time: "O(log(m * n))", space: "O(1)"}
# prompt: A non-empty m x n grid of integers is sorted so that reading it row by row,
#   left to right, never goes down, and each row starts above where the previous one
#   ended. Report whether a target value occurs in it, in O(log(m * n)) time.
# notes: Treat the grid as one sorted list of length rows * cols; position mid lives
#   at row mid // cols and column mid % cols (divide by cols, not rows).
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def searchMatrix(self, matrix: List[List[int]], target: int) -> bool:
        # @prefill-end
        # @type-start
        rows, cols = len(matrix), len(matrix[0])
        lo, hi = 0, rows * cols - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            val = matrix[mid // cols][mid % cols]  # @blank
            if val == target:
                return True
            if val < target:
                lo = mid + 1
            else:
                hi = mid - 1
        return False


# @type-end


# @tests
def brute_search_matrix(matrix, target):
    return any(target in row for row in matrix)


def test_found_and_missing():
    s = Solution()
    grid = [[2, 4, 7], [9, 12, 13], [18, 21, 25], [30, 31, 40]]
    assert s.searchMatrix(grid, 13)
    assert s.searchMatrix(grid, 2)
    assert s.searchMatrix(grid, 40)
    assert s.searchMatrix(grid, 18)
    assert not s.searchMatrix(grid, 8)
    assert not s.searchMatrix(grid, 41)
    assert not s.searchMatrix(grid, 1)


def test_edges():
    s = Solution()
    assert s.searchMatrix([[5]], 5)
    assert not s.searchMatrix([[5]], 6)
    assert s.searchMatrix([[1, 3, 5, 7, 9]], 9)
    assert s.searchMatrix([[1], [4], [6]], 4)
    assert not s.searchMatrix([[1], [4], [6]], 5)
    assert s.searchMatrix([[-3, -3], [0, 2]], -3)


def test_random_against_brute():
    s = Solution()
    rng = random.Random(74)
    for _ in range(400):
        rows, cols = rng.randint(1, 4), rng.randint(1, 4)
        flat = sorted(rng.choices(range(-10, 30), k=rows * cols))
        grid = [flat[r * cols : (r + 1) * cols] for r in range(rows)]
        target = rng.randint(-12, 32)
        assert s.searchMatrix(grid, target) == brute_search_matrix(grid, target)
