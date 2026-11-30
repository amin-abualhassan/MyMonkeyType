# ---
# id: lc.flood-fill.resolve-bfs
# title: "Flood Fill (re-solve: BFS with a deque)"
# kind: problem
# topics: [graph, grid, matrix]
# patterns: [bfs, in-place]
# structures: [grid, deque]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 733, slug: flood-fill}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# variant_of: lc.flood-fill
# drill_type: resolve
# recall: true
# requires: [deque, While]
# prompt: Re-solve Flood Fill from a blank editor, in this style - a BFS with a deque
#   from (sr, sc), repainting each pixel as it is enqueued.
# notes: Repaint on enqueue so a pixel is never queued twice; that needs the same early
#   return when color equals the original. No recursion, so no depth limit.
# ---
import random
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def floodFill(
        self, image: List[List[int]], sr: int, sc: int, color: int
    ) -> List[List[int]]:
        # @prefill-end
        # @type-start
        original = image[sr][sc]
        if original == color:
            return image
        rows, cols = len(image), len(image[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        image[sr][sc] = color
        q = deque([(sr, sc)])
        while q:
            r, c = q.popleft()
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and image[nr][nc] == original:
                    image[nr][nc] = color  # @blank
                    q.append((nr, nc))
        return image


# @type-end


# @tests
def brute_flood_fill(image, sr, sc, color):
    rows, cols = len(image), len(image[0])
    original = image[sr][sc]
    region = {(sr, sc)}
    grown = True
    while grown:
        grown = False
        for r in range(rows):
            for c in range(cols):
                if (r, c) in region or image[r][c] != original:
                    continue
                if {(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)} & region:
                    region.add((r, c))
                    grown = True
    return [
        [color if (r, c) in region else image[r][c] for c in range(cols)]
        for r in range(rows)
    ]


def test_region_stops_at_other_colours():
    s = Solution()
    image = [[5, 0, 5], [5, 0, 5], [5, 5, 5]]
    assert s.floodFill(image, 0, 0, 8) == [[8, 0, 8], [8, 0, 8], [8, 8, 8]]
    image = [[1, 2, 1]]
    assert s.floodFill(image, 0, 0, 9) == [[9, 2, 1]]


def test_same_colour_and_large():
    s = Solution()
    assert s.floodFill([[0]], 0, 0, 0) == [[0]]
    assert s.floodFill([[4, 1], [1, 1]], 1, 0, 1) == [[4, 1], [1, 1]]
    big = [[3] * 60 for _ in range(60)]
    assert s.floodFill(big, 59, 0, 1) == [[1] * 60 for _ in range(60)]


def test_random_against_brute():
    rng = random.Random(7332)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        image = [[rng.randint(0, 2) for _ in range(cols)] for _ in range(rows)]
        sr, sc = rng.randrange(rows), rng.randrange(cols)
        color = rng.randint(0, 2)
        expected = brute_flood_fill(image, sr, sc, color)
        assert Solution().floodFill(image, sr, sc, color) == expected
