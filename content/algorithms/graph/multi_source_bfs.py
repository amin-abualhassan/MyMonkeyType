# ---
# id: algo.graph.multi-source-bfs
# title: Multi-source BFS (distance to the nearest 0)
# kind: algorithm
# topics: [graph, grid, matrix, shortest-path]
# patterns: [multi-source-bfs, bfs]
# structures: [deque, grid]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: For every cell of a grid, return the number of up/down/left/right steps
#   to the nearest cell that holds 0 (-1 if the grid has no 0 reachable).
# notes: Put every source in the queue at distance 0 before the loop starts; one
#   BFS then grows all fronts together, so the first time a cell is reached is
#   from its nearest source.
# related: [algo.graph.bfs-grid]
# ---
from collections import deque


# @type-start
def multi_source_bfs(grid: list[list[int]]) -> list[list[int]]:
    rows, cols = len(grid), len(grid[0])
    dist = [[-1] * cols for _ in range(rows)]
    q = deque()
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 0:
                dist[r][c] = 0
                q.append((r, c))
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    while q:
        r, c = q.popleft()
        for dr, dc in dirs:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))
    return dist


# @type-end


# @tests
def test_nearest_zero():
    grid = [
        [1, 1, 1],
        [1, 0, 1],
        [1, 1, 1],
    ]
    assert multi_source_bfs(grid) == [[2, 1, 2], [1, 0, 1], [2, 1, 2]]


def test_several_sources_meet():
    grid = [[0, 1, 1, 1, 1, 0]]
    assert multi_source_bfs(grid) == [[0, 1, 2, 2, 1, 0]]
    grid = [
        [0, 1, 1],
        [1, 1, 1],
        [1, 1, 0],
    ]
    assert multi_source_bfs(grid) == [[0, 1, 2], [1, 2, 1], [2, 1, 0]]


def test_no_source_and_all_sources():
    assert multi_source_bfs([[1, 1], [1, 1]]) == [[-1, -1], [-1, -1]]
    assert multi_source_bfs([[0, 0], [0, 0]]) == [[0, 0], [0, 0]]
    assert multi_source_bfs([[1]]) == [[-1]]
