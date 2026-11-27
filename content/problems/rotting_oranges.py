# ---
# id: lc.rotting-oranges
# title: Rotting Oranges
# kind: problem
# topics: [graph, grid, matrix, simulation]
# patterns: [multi-source-bfs, bfs, level-order]
# structures: [deque, grid]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 994, slug: rotting-oranges}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: Grid cells are 0 (empty), 1 (fresh orange) or 2 (rotten orange). Every
#   minute, each fresh orange directly above, below, left or right of a rotten one
#   rots too. Return the minutes until no fresh orange is left, or -1 if some can
#   never rot.
# notes: Multi-source BFS: queue every rotten orange at minute 0 and count the fresh
#   ones, then process one level per minute. Loop only while fresh oranges remain, or
#   the last level adds one minute too many.
# related: [algo.graph.multi-source-bfs]
# ---
import random
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def orangesRotting(self, grid: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        rows, cols = len(grid), len(grid[0])
        q = deque()
        fresh = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == 2:
                    q.append((r, c))
                elif grid[r][c] == 1:
                    fresh += 1
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        minutes = 0
        while q and fresh > 0:  # @blank
            for _ in range(len(q)):
                r, c = q.popleft()
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                        grid[nr][nc] = 2
                        fresh -= 1
                        q.append((nr, nc))
            minutes += 1
        return minutes if fresh == 0 else -1  # @blank


# @type-end


# @tests
def brute_rotting(grid):
    grid = [row[:] for row in grid]
    rows, cols = len(grid), len(grid[0])
    minutes = 0
    while True:
        to_rot = []
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] != 1:
                    continue
                for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 2:
                        to_rot.append((r, c))
                        break
        if not to_rot:
            break
        for r, c in to_rot:
            grid[r][c] = 2
        minutes += 1
    return -1 if any(1 in row for row in grid) else minutes


def test_spreads_each_minute():
    s = Solution()
    assert s.orangesRotting([[2, 1, 1, 0], [0, 0, 1, 1], [1, 0, 0, 1]]) == -1
    assert s.orangesRotting([[2, 1, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1]]) == 8
    assert s.orangesRotting([[2, 1, 1], [1, 1, 1], [1, 1, 2]]) == 2


def test_edges():
    s = Solution()
    assert s.orangesRotting([[0]]) == 0
    assert s.orangesRotting([[2]]) == 0
    assert s.orangesRotting([[1]]) == -1
    assert s.orangesRotting([[2, 0, 2], [0, 0, 0]]) == 0
    assert s.orangesRotting([[2, 0, 1]]) == -1


def test_random_against_brute():
    rng = random.Random(994)
    for _ in range(300):
        rows, cols = rng.randint(1, 5), rng.randint(1, 5)
        grid = [[rng.choice([0, 1, 1, 1, 2]) for _ in range(cols)] for _ in range(rows)]
        expected = brute_rotting(grid)
        assert Solution().orangesRotting([row[:] for row in grid]) == expected
