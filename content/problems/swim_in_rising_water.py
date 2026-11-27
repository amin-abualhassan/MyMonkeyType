# ---
# id: lc.swim-in-rising-water
# title: Swim In Rising Water
# kind: problem
# topics: [graph, shortest-path, grid, heap]
# patterns: [shortest-path, greedy]
# structures: [heap, grid, set]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 778, slug: swim-in-rising-water}
# complexity: {time: "O(n^2 log n)", space: "O(n^2)"}
# prompt: An n x n grid holds every number from 0 to n*n - 1 once, as cell heights.
#   At time t the water stands at level t, and you may swim between two side-by-side
#   cells (no diagonals) whenever both heights are at most t, taking no time. Return
#   the earliest t at which the bottom-right cell can be reached from the top-left.
# notes: Dijkstra where a path costs its highest cell: push max(t, grid[nr][nc]) and
#   return t the first time the target corner is popped. Binary search on t with a
#   BFS also works.
# related: [algo.graph.dijkstra]
# ---
import heapq
import random
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def swimInWater(self, grid: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        n = len(grid)
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        seen = {(0, 0)}
        heap = [(grid[0][0], 0, 0)]
        while heap:
            t, r, c = heapq.heappop(heap)
            if r == n - 1 and c == n - 1:
                return t
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < n and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    heapq.heappush(heap, (max(t, grid[nr][nc]), nr, nc))  # @blank


# @type-end


# @tests
def reachable(grid, t):
    n = len(grid)
    if grid[0][0] > t:
        return False
    seen = {(0, 0)}
    q = deque([(0, 0)])
    while q:
        r, c = q.popleft()
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < n and 0 <= nc < n and (nr, nc) not in seen:
                if grid[nr][nc] <= t:
                    seen.add((nr, nc))
                    q.append((nr, nc))
    return (n - 1, n - 1) in seen


def brute_swim(grid):
    t = 0
    while not reachable(grid, t):
        t += 1
    return t


def test_swim():
    s = Solution()
    assert s.swimInWater([[0, 3], [1, 2]]) == 2
    assert s.swimInWater([[3, 0], [2, 1]]) == 3
    grid = [[0, 8, 7], [1, 6, 2], [3, 4, 5]]
    assert s.swimInWater(grid) == 5


def test_edges():
    s = Solution()
    assert s.swimInWater([[0]]) == 0
    assert s.swimInWater([[1, 0], [2, 3]]) == 3
    grid = [[0, 1, 2], [7, 8, 3], [6, 5, 4]]
    assert s.swimInWater(grid) == 4
    grid = [[0, 5, 4], [8, 6, 3], [1, 2, 7]]
    assert s.swimInWater(grid) == 7


def test_random_against_brute():
    rng = random.Random(778)
    for _ in range(250):
        n = rng.randint(1, 5)
        cells = rng.sample(range(n * n), n * n)
        grid = [cells[r * n : (r + 1) * n] for r in range(n)]
        assert Solution().swimInWater(grid) == brute_swim(grid)
