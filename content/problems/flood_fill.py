# ---
# id: lc.flood-fill
# title: Flood Fill
# kind: problem
# topics: [graph, grid, matrix, recursion]
# patterns: [dfs, in-place]
# structures: [grid]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 733, slug: flood-fill}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: An image is a grid of colour numbers. Starting at pixel (sr, sc), repaint it
#   with color, and likewise every pixel of the same original colour that links to it
#   through up/down/left/right steps. Return the image.
# notes: If the new colour equals the old one, return right away: repainted pixels
#   would still match the old colour and the DFS would never stop.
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
    region = {(sr, sc)}
    grown = True
    while grown:
        grown = False
        for r in range(rows):
            for c in range(cols):
                if (r, c) in region or image[r][c] != original:
                    continue
                near = ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1))
                if any(cell in region for cell in near):
                    region.add((r, c))
                    grown = True
    res = [row[:] for row in image]
    for r, c in region:
        res[r][c] = color
    return res


def test_fills_one_region():
    s = Solution()
    image = [[1, 1, 0], [0, 1, 0], [1, 0, 1]]
    assert s.floodFill(image, 0, 0, 3) == [[3, 3, 0], [0, 3, 0], [1, 0, 1]]
    ring = [[2, 2, 2], [2, 4, 2], [2, 2, 2]]
    assert s.floodFill(ring, 1, 1, 9) == [[2, 2, 2], [2, 9, 2], [2, 2, 2]]
    ring = [[2, 2, 2], [2, 4, 2], [2, 2, 2]]
    assert s.floodFill(ring, 0, 2, 0) == [[0, 0, 0], [0, 4, 0], [0, 0, 0]]


def test_edges():
    s = Solution()
    assert s.floodFill([[5]], 0, 0, 7) == [[7]]
    assert s.floodFill([[0, 0], [0, 1]], 0, 0, 0) == [[0, 0], [0, 1]]
    assert s.floodFill([[1, 1], [1, 1]], 1, 1, 1) == [[1, 1], [1, 1]]


def test_random_against_brute():
    rng = random.Random(733)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        colours = rng.randint(1, 3)
        image = [[rng.randint(0, colours) for _ in range(cols)] for _ in range(rows)]
        sr, sc = rng.randrange(rows), rng.randrange(cols)
        color = rng.randint(0, colours)
        expected = brute_flood_fill(image, sr, sc, color)
        assert Solution().floodFill(image, sr, sc, color) == expected
