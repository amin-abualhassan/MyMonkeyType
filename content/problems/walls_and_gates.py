# ---
# id: lc.walls-and-gates
# title: Walls And Gates
# kind: problem
# topics: [graph, grid, matrix, shortest-path]
# patterns: [multi-source-bfs, bfs, in-place]
# structures: [deque, grid]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 286, slug: walls-and-gates}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: In a grid of rooms, -1 is a wall, 0 is a gate and 2**31 - 1 is an empty
#   room. In place, set every empty room to its number of up/down/left/right steps to
#   the closest gate, never walking through walls. Rooms that cannot reach any gate
#   keep 2**31 - 1.
# notes: Start the BFS from all gates at once, not from every room: a room is first
#   reached from its nearest gate, and the "still empty" check doubles as the seen
#   set.
# related: [algo.graph.multi-source-bfs]
# ---
import random
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def wallsAndGates(self, rooms: List[List[int]]) -> None:
        # @prefill-end
        # @type-start
        rows, cols = len(rooms), len(rooms[0])
        INF = 2**31 - 1
        q = deque()
        for r in range(rows):
            for c in range(cols):
                if rooms[r][c] == 0:
                    q.append((r, c))
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        while q:
            r, c = q.popleft()
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and rooms[nr][nc] == INF:
                    rooms[nr][nc] = rooms[r][c] + 1  # @blank
                    q.append((nr, nc))


# @type-end


# @tests
INF = 2**31 - 1


def brute_walls(rooms):
    rows, cols = len(rooms), len(rooms[0])
    res = [row[:] for row in rooms]
    for r in range(rows):
        for c in range(cols):
            if rooms[r][c] != INF:
                continue
            dist = {(r, c): 0}
            q = deque([(r, c)])
            while q:
                cr, cc = q.popleft()
                if rooms[cr][cc] == 0:
                    res[r][c] = dist[(cr, cc)]
                    break
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in dist:
                        if rooms[nr][nc] != -1:
                            dist[(nr, nc)] = dist[(cr, cc)] + 1
                            q.append((nr, nc))
    return res


def filled(rooms):
    assert Solution().wallsAndGates(rooms) is None
    return rooms


def test_nearest_gate():
    rooms = [
        [0, INF, -1, INF],
        [INF, -1, INF, INF],
        [INF, INF, INF, 0],
    ]
    assert filled(rooms) == [
        [0, 1, -1, 2],
        [1, -1, 2, 1],
        [2, 2, 1, 0],
    ]


def test_walls_block_and_unreachable_rooms():
    assert filled([[0, -1, INF]]) == [[0, -1, INF]]
    assert filled([[INF, -1], [-1, 0]]) == [[INF, -1], [-1, 0]]
    assert filled([[0, INF, INF, 0]]) == [[0, 1, 1, 0]]


def test_edges():
    assert filled([[0]]) == [[0]]
    assert filled([[INF]]) == [[INF]]
    assert filled([[-1]]) == [[-1]]
    assert filled([[INF, INF], [INF, INF]]) == [[INF, INF], [INF, INF]]


def test_random_against_brute():
    rng = random.Random(286)
    for _ in range(300):
        rows, cols = rng.randint(1, 5), rng.randint(1, 5)
        rooms = [
            [rng.choice([INF, INF, INF, -1, 0]) for _ in range(cols)]
            for _ in range(rows)
        ]
        expected = brute_walls(rooms)
        Solution().wallsAndGates(rooms)
        assert rooms == expected
