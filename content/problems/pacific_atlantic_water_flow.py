# ---
# id: lc.pacific-atlantic-water-flow
# title: Pacific Atlantic Water Flow
# kind: problem
# topics: [graph, grid, matrix, recursion]
# patterns: [dfs]
# structures: [grid, set]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 417, slug: pacific-atlantic-water-flow}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: A grid holds the heights of an island. The Pacific touches its top and left
#   edges, the Atlantic its bottom and right edges. Rain runs from a cell into any
#   side neighbour that is no higher, and from an edge cell into the ocean on that
#   edge. List every [r, c] whose rain can reach both oceans, in any order.
# notes: Search uphill from the oceans instead of downhill from every cell: one DFS per
#   ocean from its edge cells, stepping to neighbours at least as high, then
#   intersect the two reached sets.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def pacificAtlantic(self, heights: List[List[int]]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        rows, cols = len(heights), len(heights[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        pac, atl = set(), set()

        def dfs(r: int, c: int, seen: set) -> None:
            seen.add((r, c))
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
                    if heights[nr][nc] >= heights[r][c]:  # @blank
                        dfs(nr, nc, seen)

        for r in range(rows):
            dfs(r, 0, pac)
            dfs(r, cols - 1, atl)
        for c in range(cols):
            dfs(0, c, pac)
            dfs(rows - 1, c, atl)
        return [[r, c] for r, c in pac & atl]  # @blank


# @type-end


# @tests
def brute_both_oceans(heights):
    rows, cols = len(heights), len(heights[0])
    res = []
    for r in range(rows):
        for c in range(cols):
            seen = {(r, c)}
            stack = [(r, c)]
            pacific = atlantic = False
            while stack:
                cr, cc = stack.pop()
                pacific = pacific or cr == 0 or cc == 0
                atlantic = atlantic or cr == rows - 1 or cc == cols - 1
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
                        if heights[nr][nc] <= heights[cr][cc]:
                            seen.add((nr, nc))
                            stack.append((nr, nc))
            if pacific and atlantic:
                res.append([r, c])
    return res


def test_spiral():
    heights = [
        [1, 2, 3],
        [8, 9, 4],
        [7, 6, 5],
    ]
    res = sorted(Solution().pacificAtlantic(heights))
    assert res == [[0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]]


def test_small_grids():
    s = Solution()
    assert s.pacificAtlantic([[7]]) == [[0, 0]]
    assert sorted(s.pacificAtlantic([[1, 2], [4, 3]])) == [[0, 1], [1, 0], [1, 1]]
    assert sorted(s.pacificAtlantic([[5, 5, 5]])) == [[0, 0], [0, 1], [0, 2]]
    flat = [[2, 2], [2, 2]]
    assert sorted(s.pacificAtlantic(flat)) == [[0, 0], [0, 1], [1, 0], [1, 1]]


def test_basin_reaches_neither():
    heights = [
        [3, 3, 3, 3],
        [3, 1, 1, 3],
        [3, 3, 3, 3],
    ]
    res = sorted(Solution().pacificAtlantic(heights))
    assert [1, 1] not in res and [1, 2] not in res
    assert [0, 3] in res and [2, 0] in res and [1, 0] in res


def test_random_against_brute():
    rng = random.Random(417)
    for _ in range(300):
        rows, cols = rng.randint(1, 5), rng.randint(1, 5)
        top = rng.randint(1, 6)
        heights = [[rng.randint(0, top) for _ in range(cols)] for _ in range(rows)]
        res = sorted(Solution().pacificAtlantic(heights))
        assert res == brute_both_oceans(heights)
