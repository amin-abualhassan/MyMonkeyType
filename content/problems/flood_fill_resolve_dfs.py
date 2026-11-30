# ---
# id: lc.flood-fill.resolve-dfs
# title: "Flood Fill (re-solve: recursive DFS)"
# kind: problem
# topics: [graph, grid, matrix, recursion]
# patterns: [dfs, in-place]
# structures: [grid]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 733, slug: flood-fill}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# variant_of: lc.flood-fill
# drill_type: resolve
# recall: true
# forbids: [While, deque]
# prompt: Re-solve Flood Fill from a blank editor, in this style - a recursive dfs that
#   repaints a pixel and calls itself on each neighbour still in the original colour.
# notes: Return early when color equals the original colour, or repainted pixels still
#   match and the recursion never ends. Repainting doubles as the visited mark.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def floodFill(
        self, image: List[List[int]], sr: int, sc: int, color: int
    ) -> List[List[int]]:
        # @prefill-end
        # @type-start
        original = image[sr][sc]
        if original == color:  # @blank
            return image
        rows, cols = len(image), len(image[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

        def dfs(r: int, c: int) -> None:
            image[r][c] = color
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and image[nr][nc] == original:
                    dfs(nr, nc)

        dfs(sr, sc)
        return image


# @type-end


# @tests
def brute_flood_fill(image, sr, sc, color):
    rows, cols = len(image), len(image[0])
    original = image[sr][sc]
    region = set()
    stack = [(sr, sc)]
    while stack:
        r, c = stack.pop()
        if (r, c) in region or not (0 <= r < rows and 0 <= c < cols):
            continue
        if image[r][c] != original:
            continue
        region.add((r, c))
        stack.extend([(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)])
    return [
        [color if (r, c) in region else image[r][c] for c in range(cols)]
        for r in range(rows)
    ]


def test_region_stops_at_other_colours():
    s = Solution()
    image = [[4, 4, 1], [1, 4, 1], [4, 1, 4]]
    assert s.floodFill(image, 1, 1, 0) == [[0, 0, 1], [1, 0, 1], [4, 1, 4]]
    image = [[2, 3], [3, 2]]
    assert s.floodFill(image, 0, 0, 7) == [[7, 3], [3, 2]]


def test_same_colour_and_single_pixel():
    s = Solution()
    assert s.floodFill([[6]], 0, 0, 1) == [[1]]
    assert s.floodFill([[3, 3], [3, 3]], 0, 1, 3) == [[3, 3], [3, 3]]
    big = [[0] * 12 for _ in range(12)]
    assert s.floodFill(big, 5, 5, 2) == [[2] * 12 for _ in range(12)]


def test_random_against_brute():
    rng = random.Random(7331)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        image = [[rng.randint(0, 2) for _ in range(cols)] for _ in range(rows)]
        sr, sc = rng.randrange(rows), rng.randrange(cols)
        color = rng.randint(0, 2)
        expected = brute_flood_fill(image, sr, sc, color)
        assert Solution().floodFill(image, sr, sc, color) == expected
