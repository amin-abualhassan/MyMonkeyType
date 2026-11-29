# ---
# id: lc.number-of-islands.resolve-dfs-sink
# title: "Number of Islands (re-solve: recursive DFS that sinks land)"
# kind: problem
# topics: [graph, grid, matrix, connectivity, recursion]
# patterns: [dfs, in-place]
# structures: [grid]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 200, slug: number-of-islands}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# variant_of: lc.number-of-islands
# drill_type: resolve
# recall: true
# forbids: [While, deque, set]
# prompt: Re-solve Number of Islands from a blank editor, in this style - a recursive
#   dfs that sinks every land cell it reaches to "0", on a copy of the grid, so no
#   seen set is needed.
# notes: Sinking marks cells visited without a set; copy the rows first so the caller's
#   map is left alone. The recursion can go rows * cols deep on one big island.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def numIslands(self, grid: List[List[str]]) -> int:
        # @prefill-end
        # @type-start
        grid = [row[:] for row in grid]
        rows, cols = len(grid), len(grid[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

        def dfs(r: int, c: int) -> None:
            grid[r][c] = "0"  # @blank
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "1":
                    dfs(nr, nc)

        res = 0
        for r in range(rows):
            for c in range(cols):
                if grid[r][c] == "1":
                    dfs(r, c)
                    res += 1
        return res


# @type-end


# @tests
def brute_islands(grid):
    rows, cols = len(grid), len(grid[0])
    parent = {
        (r, c): (r, c) for r in range(rows) for c in range(cols) if grid[r][c] == "1"
    }

    def find(x):
        while parent[x] != x:
            x = parent[x]
        return x

    for r, c in parent:
        for nb in ((r + 1, c), (r, c + 1)):
            if nb in parent:
                parent[find(nb)] = find((r, c))
    return len({find(x) for x in parent})


def test_corners_do_not_join():
    s = Solution()
    assert s.numIslands([list("101"), list("010"), list("101")]) == 5
    assert s.numIslands([list("1100"), list("0110"), list("0011")]) == 1
    assert s.numIslands([list("10001")]) == 2


def test_edges_and_grid_kept():
    s = Solution()
    assert s.numIslands([["0"]]) == 0
    assert s.numIslands([["1"]]) == 1
    grid = [list("11"), list("01")]
    assert s.numIslands(grid) == 1
    assert grid == [list("11"), list("01")]
    assert s.numIslands([["1"] * 15 for _ in range(15)]) == 1


def test_random_against_brute():
    rng = random.Random(2001)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        p = rng.random()
        grid = [
            ["1" if rng.random() < p else "0" for _ in range(cols)] for _ in range(rows)
        ]
        assert Solution().numIslands(grid) == brute_islands(grid)
