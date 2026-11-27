# ---
# id: algo.graph.a-star
# title: A* search on a grid (Manhattan heuristic)
# kind: algorithm
# topics: [graph, grid, shortest-path]
# patterns: [a-star, shortest-path]
# structures: [heap, grid, hashmap]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(R·C log(R·C)) worst case", space: "O(R·C)"}
# prompt: In a grid of 0 (open) and 1 (wall), moving up, down, left or right one
#   step at a time, return the fewest steps from start to goal, or -1 if goal
#   cannot be reached. Search towards the goal with a heuristic.
# notes: Order the heap by f = g + h, where g is the steps so far and h the Manhattan
#   distance to goal. Manhattan never overestimates on a 4-way unit grid, so the
#   first time goal is popped its g is optimal. Skip stale entries like Dijkstra.
# related: [algo.graph.dijkstra, algo.graph.bfs-grid]
# ---
import heapq
import random
from collections import deque


# @type-start
def a_star(grid: list[list[int]], start: tuple[int, int], goal: tuple[int, int]) -> int:
    rows, cols = len(grid), len(grid[0])
    if grid[start[0]][start[1]] or grid[goal[0]][goal[1]]:
        return -1
    dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

    def h(r: int, c: int) -> int:
        return abs(r - goal[0]) + abs(c - goal[1])

    dist = {start: 0}
    heap = [(h(*start), 0, start)]
    while heap:
        _, g, (r, c) = heapq.heappop(heap)
        if (r, c) == goal:
            return g
        if g > dist[(r, c)]:
            continue
        for dr, dc in dirs:
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0:
                ng = g + 1
                if ng < dist.get((nr, nc), float("inf")):
                    dist[(nr, nc)] = ng
                    heapq.heappush(heap, (ng + h(nr, nc), ng, (nr, nc)))  # @blank
    return -1


# @type-end


# @tests
def brute_steps(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    if grid[start[0]][start[1]] or grid[goal[0]][goal[1]]:
        return -1
    dist = {start: 0}
    q = deque([start])
    while q:
        r, c = q.popleft()
        for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
            nr, nc = r + dr, c + dc
            inside = 0 <= nr < rows and 0 <= nc < cols
            if inside and grid[nr][nc] == 0 and (nr, nc) not in dist:
                dist[(nr, nc)] = dist[(r, c)] + 1
                q.append((nr, nc))
    return dist.get(goal, -1)


def test_detour_around_wall():
    grid = [
        [0, 0, 0, 0],
        [1, 1, 1, 0],
        [0, 0, 0, 0],
        [0, 1, 1, 1],
    ]
    assert a_star(grid, (0, 0), (2, 0)) == 8
    assert a_star(grid, (0, 0), (3, 0)) == 9
    assert a_star(grid, (2, 0), (0, 0)) == 8


def test_edge_cases():
    assert a_star([[0]], (0, 0), (0, 0)) == 0
    assert a_star([[0, 0]], (0, 1), (0, 0)) == 1
    assert a_star([[1, 0]], (0, 0), (0, 1)) == -1
    assert a_star([[0, 1]], (0, 0), (0, 1)) == -1


def test_unreachable():
    grid = [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, 0],
    ]
    assert a_star(grid, (0, 0), (2, 2)) == -1
    assert a_star(grid, (2, 0), (0, 2)) == 4


def test_matches_brute_force():
    rng = random.Random(104)
    for _ in range(300):
        rows, cols = rng.randint(1, 7), rng.randint(1, 7)
        grid = [[int(rng.random() < 0.3) for _ in range(cols)] for _ in range(rows)]
        start = (rng.randrange(rows), rng.randrange(cols))
        goal = (rng.randrange(rows), rng.randrange(cols))
        assert a_star(grid, start, goal) == brute_steps(grid, start, goal)
