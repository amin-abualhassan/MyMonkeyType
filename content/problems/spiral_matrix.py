# ---
# id: lc.spiral-matrix
# title: Spiral Matrix
# kind: problem
# topics: [array, matrix, simulation]
# patterns: [simulation]
# structures: [matrix]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 54, slug: spiral-matrix}
# complexity: {time: "O(m * n)", space: "O(1) besides the output"}
# prompt: Walk an m x n grid from its top-left cell: right along the top edge, down
#   the right edge, left along the bottom, up the left side, then keep circling
#   inward. Return the values in the order they are visited.
# notes: Keep four bounds and shrink one after each side. Re-check top <= bottom and
#   left <= right before the bottom and left passes, or a lone row or column is
#   read twice.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def spiralOrder(self, matrix: List[List[int]]) -> List[int]:
        # @prefill-end
        # @type-start
        res = []
        top, bottom = 0, len(matrix) - 1
        left, right = 0, len(matrix[0]) - 1
        while top <= bottom and left <= right:
            for c in range(left, right + 1):
                res.append(matrix[top][c])
            top += 1
            for r in range(top, bottom + 1):
                res.append(matrix[r][right])
            right -= 1
            if top <= bottom:  # @blank
                for c in range(right, left - 1, -1):
                    res.append(matrix[bottom][c])
                bottom -= 1
            if left <= right:  # @blank
                for r in range(bottom, top - 1, -1):
                    res.append(matrix[r][left])
                left += 1
        return res


# @type-end


# @tests
def brute_spiral(grid):
    rows, cols = len(grid), len(grid[0])
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    seen = set()
    res = []
    r = c = d = 0
    for _ in range(rows * cols):
        res.append(grid[r][c])
        seen.add((r, c))
        nr, nc = r + dirs[d][0], c + dirs[d][1]
        if not (0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen):
            d = (d + 1) % 4
            nr, nc = r + dirs[d][0], c + dirs[d][1]
        r, c = nr, nc
    return res


def test_spiral():
    s = Solution()
    assert s.spiralOrder([[4, 5], [7, 6]]) == [4, 5, 6, 7]
    grid = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]
    assert s.spiralOrder(grid) == [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]


def test_thin_shapes():
    s = Solution()
    assert s.spiralOrder([[9]]) == [9]
    assert s.spiralOrder([[1, 2, 3]]) == [1, 2, 3]
    assert s.spiralOrder([[1], [2], [3]]) == [1, 2, 3]
    assert s.spiralOrder([[1, 2], [3, 4], [5, 6]]) == [1, 2, 4, 6, 5, 3]
    assert s.spiralOrder([[1, 2, 3], [4, 5, 6]]) == [1, 2, 3, 6, 5, 4]


def test_random_against_brute():
    rng = random.Random(54)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        values = rng.sample(range(-100, 100), rows * cols)
        grid = [values[r * cols : (r + 1) * cols] for r in range(rows)]
        assert Solution().spiralOrder(grid) == brute_spiral(grid)
