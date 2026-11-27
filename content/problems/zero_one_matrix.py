# ---
# id: lc.01-matrix
# title: 01 Matrix
# kind: problem
# topics: [graph, grid, matrix, shortest-path]
# patterns: [multi-source-bfs, bfs]
# structures: [deque, grid]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 542, slug: 01-matrix}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: A matrix holds only 0s and 1s, with at least one 0. Build a matrix of the
#   same size in which each cell holds the number of up/down/left/right steps from
#   that cell to the nearest 0.
# notes: Multi-source BFS from every 0 at once; a cell's distance is final the first
#   time it is reached. A separate BFS from every 1 would cost O((rows * cols)^2).
# related: [algo.graph.multi-source-bfs]
# ---
import random
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def updateMatrix(self, mat: List[List[int]]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        rows, cols = len(mat), len(mat[0])
        dist = [[-1] * cols for _ in range(rows)]
        q = deque()
        for r in range(rows):
            for c in range(cols):
                if mat[r][c] == 0:
                    dist[r][c] = 0  # @blank
                    q.append((r, c))
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        while q:
            r, c = q.popleft()
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and dist[nr][nc] == -1:
                    dist[nr][nc] = dist[r][c] + 1  # @blank
                    q.append((nr, nc))
        return dist


# @type-end


# @tests
def brute_update_matrix(mat):
    rows, cols = len(mat), len(mat[0])
    zeros = [(r, c) for r in range(rows) for c in range(cols) if mat[r][c] == 0]
    return [
        [min(abs(r - zr) + abs(c - zc) for zr, zc in zeros) for c in range(cols)]
        for r in range(rows)
    ]


def test_distances():
    s = Solution()
    assert s.updateMatrix([[1, 1, 1], [1, 1, 1], [1, 1, 0]]) == [
        [4, 3, 2],
        [3, 2, 1],
        [2, 1, 0],
    ]
    assert s.updateMatrix([[1, 0, 1, 1]]) == [[1, 0, 1, 2]]
    assert s.updateMatrix([[0, 1], [1, 1]]) == [[0, 1], [1, 2]]


def test_edges():
    s = Solution()
    assert s.updateMatrix([[0]]) == [[0]]
    assert s.updateMatrix([[0, 0], [0, 0]]) == [[0, 0], [0, 0]]
    assert s.updateMatrix([[1], [1], [0], [1]]) == [[2], [1], [0], [1]]


def test_input_not_changed():
    mat = [[1, 0], [1, 1]]
    assert Solution().updateMatrix(mat) == [[1, 0], [2, 1]]
    assert mat == [[1, 0], [1, 1]]


def test_random_against_brute():
    rng = random.Random(542)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        p = rng.random()
        mat = [[int(rng.random() < p) for _ in range(cols)] for _ in range(rows)]
        mat[rng.randrange(rows)][rng.randrange(cols)] = 0
        assert Solution().updateMatrix(mat) == brute_update_matrix(mat)
