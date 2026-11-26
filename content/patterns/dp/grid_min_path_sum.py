# ---
# id: pattern.dp.grid-min-path-sum
# title: 2-D grid DP (cheapest path moving right or down)
# kind: pattern
# topics: [dp, grid, matrix]
# patterns: [dp-2d]
# structures: [grid, matrix]
# difficulty: medium
# sources: [core]
# tags: [min-path-sum, unique-paths]
# complexity: {time: "O(rows · cols)", space: "O(rows · cols)"}
# prompt: grid is non-empty with non-negative costs. Moving only right or down, return
#   the smallest total cost of a path from the top-left to the bottom-right cell,
#   counting both ends.
# notes: dp[r][c] is the cheapest way to reach (r, c). The first row and column have
#   only one way in, so fill them first; every other cell adds its cost to the
#   min of the cell above and the cell to the left. Swap min for + to count paths.
# ---
import random
from itertools import combinations


# @type-start
def min_path_sum(grid: list[list[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    dp = [[0] * cols for _ in range(rows)]
    dp[0][0] = grid[0][0]
    for r in range(1, rows):
        dp[r][0] = dp[r - 1][0] + grid[r][0]
    for c in range(1, cols):
        dp[0][c] = dp[0][c - 1] + grid[0][c]
    for r in range(1, rows):
        for c in range(1, cols):
            dp[r][c] = grid[r][c] + min(dp[r - 1][c], dp[r][c - 1])
    return dp[-1][-1]


# @type-end


# @tests
def brute_force(grid):
    rows, cols = len(grid), len(grid[0])
    steps = rows + cols - 2
    best = float("inf")
    for downs in combinations(range(steps), rows - 1):
        r = c = 0
        total = grid[0][0]
        for step in range(steps):
            if step in downs:
                r += 1
            else:
                c += 1
            total += grid[r][c]
        best = min(best, total)
    return best


def test_min_path_sum():
    assert min_path_sum([[2, 9, 1], [3, 4, 8], [7, 1, 2]]) == 12
    assert min_path_sum([[1, 5], [2, 1]]) == 4


def test_edges():
    assert min_path_sum([[5]]) == 5
    assert min_path_sum([[1, 2, 3]]) == 6
    assert min_path_sum([[1], [2], [3]]) == 6
    assert min_path_sum([[0, 0], [0, 0]]) == 0


def test_matches_brute_force():
    rng = random.Random(41)
    for _ in range(150):
        rows, cols = rng.randint(1, 5), rng.randint(1, 5)
        grid = [[rng.randint(0, 9) for _ in range(cols)] for _ in range(rows)]
        assert min_path_sum(grid) == brute_force(grid)
