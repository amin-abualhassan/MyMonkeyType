# ---
# id: algo.graph.bfs-grid
# title: BFS on a grid (shortest path, 4 directions)
# kind: algorithm
# topics: [graph, grid, matrix, shortest-path]
# patterns: [bfs]
# structures: [deque, grid, set]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: In a grid of 0 (open) and 1 (wall), return the fewest steps from the
#   top-left cell to the bottom-right cell moving up, down, left or right, or -1
#   if there is no path.
# notes: Carry the step count in the queue and add a cell to seen when you enqueue
#   it. Check that the start itself is open before you begin.
# related: [algo.graph.bfs, algo.graph.multi-source-bfs]
# ---
from collections import deque


# @type-start
def grid_bfs(grid: list[list[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    if grid[0][0] == 1:
        return -1
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    q = deque([(0, 0, 0)])
    seen = {(0, 0)}
    while q:
        r, c, d = q.popleft()
        if r == rows - 1 and c == cols - 1:
            return d
        for dr, dc in dirs:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in seen:
                if grid[nr][nc] == 0:
                    seen.add((nr, nc))
                    q.append((nr, nc, d + 1))
    return -1


# @type-end


# @tests
def test_grid_bfs_path():
    grid = [
        [0, 0, 0, 0],
        [1, 1, 0, 1],
        [0, 0, 0, 0],
        [0, 1, 1, 0],
    ]
    assert grid_bfs(grid) == 6
    assert grid_bfs([[0, 0], [0, 0]]) == 2


def test_blocked():
    assert grid_bfs([[0, 1], [1, 0]]) == -1
    assert grid_bfs([[1, 0], [0, 0]]) == -1
    assert grid_bfs([[0, 0], [0, 1]]) == -1


def test_single_cell_and_detour():
    assert grid_bfs([[0]]) == 0
    grid = [
        [0, 1, 0, 0, 0],
        [0, 1, 0, 1, 0],
        [0, 0, 0, 1, 0],
    ]
    assert grid_bfs(grid) == 10
