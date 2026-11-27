# ---
# id: lc.max-area-of-island
# title: Max Area of Island
# kind: problem
# topics: [graph, grid, matrix, connectivity, recursion]
# patterns: [dfs]
# structures: [grid, set]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 695, slug: max-area-of-island}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: In a grid of 1s (land) and 0s (water), an island is a group of land cells
#   linked up, down, left or right, and its area is how many cells it has. Return the
#   largest island area, or 0 when there is no land at all.
# notes: The DFS returns the size of what it floods: 1 for the cell itself plus the
#   areas of its unseen land neighbours. Mark a cell seen on entry so no cell is
#   counted twice.
# related: [lc.number-of-islands]
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def maxAreaOfIsland(self, grid: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        rows, cols = len(grid), len(grid[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        seen = set()

        def dfs(r: int, c: int) -> int:
            seen.add((r, c))
            area = 1
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
                    if grid[nr][nc] == 1:
                        area += dfs(nr, nc)  # @blank
            return area

        res = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == 1 and (r, c) not in seen:
                    res = max(res, dfs(r, c))
        return res


# @type-end


# @tests
def brute_max_area(grid):
    rows, cols = len(grid), len(grid[0])
    label = {
        (r, c): r * cols + c for r in range(rows) for c in range(cols) if grid[r][c]
    }
    changed = True
    while changed:
        changed = False
        for r, c in label:
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if (nr, nc) in label and label[(nr, nc)] < label[(r, c)]:
                    label[(r, c)] = label[(nr, nc)]
                    changed = True
    return max(Counter(label.values()).values(), default=0)


def test_largest_island():
    s = Solution()
    grid = [
        [1, 1, 0, 0, 1],
        [0, 1, 0, 1, 1],
        [0, 0, 0, 1, 1],
        [1, 0, 0, 0, 0],
    ]
    assert s.maxAreaOfIsland(grid) == 5
    hook = [
        [0, 0, 1],
        [1, 0, 1],
        [1, 1, 1],
    ]
    assert s.maxAreaOfIsland(hook) == 6


def test_edges():
    s = Solution()
    assert s.maxAreaOfIsland([[0]]) == 0
    assert s.maxAreaOfIsland([[1]]) == 1
    assert s.maxAreaOfIsland([[0, 0], [0, 0]]) == 0
    assert s.maxAreaOfIsland([[1, 0], [0, 1]]) == 1
    assert s.maxAreaOfIsland([[1, 1], [1, 1]]) == 4


def test_random_against_brute():
    rng = random.Random(695)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        p = rng.random()
        grid = [[int(rng.random() < p) for _ in range(cols)] for _ in range(rows)]
        assert Solution().maxAreaOfIsland(grid) == brute_max_area(grid)
