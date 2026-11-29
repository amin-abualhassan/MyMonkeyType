# ---
# id: lc.number-of-islands.resolve-bfs-seen
# title: "Number of Islands (re-solve: BFS with a deque and a seen set)"
# kind: problem
# topics: [graph, grid, matrix, connectivity]
# patterns: [bfs]
# structures: [grid, deque, set]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 200, slug: number-of-islands}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# variant_of: lc.number-of-islands
# drill_type: resolve
# recall: true
# requires: [deque, set]
# prompt: Re-solve Number of Islands from a blank editor, in this style - a bfs helper
#   with a deque that floods each new island, and a seen set instead of editing the
#   grid.
# notes: Add a cell to seen when it is enqueued, not when it is popped, or the same
#   cell enters the queue several times. The grid itself is never changed.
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


def test_shapes():
    s = Solution()
    ring = [list("111"), list("101"), list("111")]
    assert s.numIslands(ring) == 1
    assert s.numIslands([list("1010"), list("0101")]) == 4
    assert s.numIslands([list("1"), list("1"), list("0"), list("1")]) == 2


def test_edges_and_grid_kept():
    s = Solution()
    assert s.numIslands([list("000")]) == 0
    assert s.numIslands([["1"] * 40 for _ in range(40)]) == 1
    grid = [list("10"), list("11")]
    assert s.numIslands(grid) == 1
    assert grid == [list("10"), list("11")]


def test_random_against_brute():
    rng = random.Random(2002)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        p = rng.random()
        grid = [
            ["1" if rng.random() < p else "0" for _ in range(cols)] for _ in range(rows)
        ]
        assert Solution().numIslands(grid) == brute_islands(grid)
