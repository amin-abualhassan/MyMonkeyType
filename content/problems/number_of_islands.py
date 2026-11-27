# ---
# id: lc.number-of-islands
# title: Number of Islands
# kind: problem
# topics: [graph, grid, matrix, connectivity]
# patterns: [bfs]
# structures: [grid, deque, set]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 200, slug: number-of-islands}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: A map is a grid of "1" (land) and "0" (water) characters. Land cells joined
#   up, down, left or right form one island; touching only at a corner does not
#   count. Return how many islands the map has.
# notes: Every unseen land cell starts a new island; flood it right away (here with a
#   BFS) so none of its cells is counted again. Mark a cell seen when you enqueue it.
# related: [algo.graph.bfs-grid, lc.max-area-of-island]
# ---
import random
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:
        # @prefill-end
        # @type-start
        rows, cols = len(grid), len(grid[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        seen = set()

        def bfs(r: int, c: int) -> None:
            q = deque([(r, c)])
            seen.add((r, c))
            while q:
                r, c = q.popleft()
                for dr, dc in dirs:
                    nr, nc = r + dr, c + dc
                    if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
                        if grid[nr][nc] == "1":
                            seen.add((nr, nc))  # @blank
                            q.append((nr, nc))

        res = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == "1" and (r, c) not in seen:  # @blank
                    bfs(r, c)
                    res += 1
        return res


# @type-end


# @tests
def grid_of(*lines):
    return [list(line) for line in lines]


def brute_islands(grid):
    rows, cols = len(grid), len(grid[0])
    label = {
        (r, c): r * cols + c
        for r in range(rows)
        for c in range(cols)
        if grid[r][c] == "1"
    }
    changed = True
    while changed:
        changed = False
        for r, c in label:
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if (nr, nc) in label and label[(nr, nc)] < label[(r, c)]:
                    label[(r, c)] = label[(nr, nc)]
                    changed = True
    return len(set(label.values()))


def test_counts_islands():
    s = Solution()
    assert s.numIslands(grid_of("10101", "11001", "00011", "10000")) == 4
    assert s.numIslands(grid_of("111", "111")) == 1
    spiral = grid_of("11111", "00001", "11101", "10001", "11111")
    assert s.numIslands(spiral) == 1


def test_edges():
    s = Solution()
    assert s.numIslands(grid_of("0")) == 0
    assert s.numIslands(grid_of("1")) == 1
    assert s.numIslands(grid_of("000", "000")) == 0
    assert s.numIslands(grid_of("10", "01")) == 2
    assert s.numIslands(grid_of("1", "0", "1")) == 2


def test_grid_not_changed():
    grid = grid_of("110", "011")
    assert Solution().numIslands(grid) == 1
    assert grid == grid_of("110", "011")


def test_random_against_brute():
    rng = random.Random(200)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        p = rng.random()
        grid = [
            ["1" if rng.random() < p else "0" for _ in range(cols)] for _ in range(rows)
        ]
        assert Solution().numIslands(grid) == brute_islands(grid)
