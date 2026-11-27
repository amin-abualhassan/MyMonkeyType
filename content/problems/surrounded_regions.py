# ---
# id: lc.surrounded-regions
# title: Surrounded Regions
# kind: problem
# topics: [graph, grid, matrix, connectivity, recursion]
# patterns: [dfs, in-place]
# structures: [grid]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 130, slug: surrounded-regions}
# complexity: {time: "O(rows * cols)", space: "O(rows * cols)"}
# prompt: A board holds "X" and "O" cells. Every group of side-connected "O" cells with
#   no cell on the board's edge is captured and becomes "X"; groups that reach the
#   edge stay as they are. Change the board in place.
# notes: Work from the edge inward. Mark every "O" reachable from an edge "O" as safe
#   ("T"), then flip the remaining "O"s to "X" and the "T"s back to "O".
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def solve(self, board: List[List[str]]) -> None:
        # @prefill-end
        # @type-start
        rows, cols = len(board), len(board[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

        def dfs(r: int, c: int) -> None:
            board[r][c] = "T"  # @blank
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and board[nr][nc] == "O":
                    dfs(nr, nc)

        for r in range(rows):
            for c in range(cols):
                on_edge = r in (0, rows - 1) or c in (0, cols - 1)  # @blank
                if on_edge and board[r][c] == "O":
                    dfs(r, c)
        for r in range(rows):
            for c in range(cols):
                if board[r][c] == "O":
                    board[r][c] = "X"
                elif board[r][c] == "T":
                    board[r][c] = "O"


# @type-end


# @tests
def board_of(*lines):
    return [list(line) for line in lines]


def solved(*lines):
    board = board_of(*lines)
    assert Solution().solve(board) is None
    return ["".join(row) for row in board]


def brute_solve(board):
    rows, cols = len(board), len(board[0])
    res = [row[:] for row in board]
    for r in range(rows):
        for c in range(cols):
            if board[r][c] != "O":
                continue
            region = {(r, c)}
            stack = [(r, c)]
            while stack:
                cr, cc = stack.pop()
                for nr, nc in ((cr + 1, cc), (cr - 1, cc), (cr, cc + 1), (cr, cc - 1)):
                    if 0 <= nr < rows and 0 <= nc < cols and (nr, nc) not in region:
                        if board[nr][nc] == "O":
                            region.add((nr, nc))
                            stack.append((nr, nc))
            if not any(x in (0, rows - 1) or y in (0, cols - 1) for x, y in region):
                res[r][c] = "X"
    return res


def test_inner_group_is_captured():
    assert solved("XXXXX", "XOOXO", "XXOXX", "OXXXX") == [
        "XXXXX",
        "XXXXO",
        "XXXXX",
        "OXXXX",
    ]
    assert solved("XXX", "XOX", "XXX") == ["XXX", "XXX", "XXX"]


def test_group_touching_the_edge_survives():
    assert solved("XXXXX", "XOOOX", "XOXOX", "XXXOX") == [
        "XXXXX",
        "XOOOX",
        "XOXOX",
        "XXXOX",
    ]
    assert solved("OXO", "XOX", "OXO") == ["OXO", "XXX", "OXO"]


def test_edges():
    assert solved("O") == ["O"]
    assert solved("X") == ["X"]
    assert solved("OO", "OO") == ["OO", "OO"]
    assert solved("XOX") == ["XOX"]


def test_random_against_brute():
    rng = random.Random(130)
    for _ in range(300):
        rows, cols = rng.randint(1, 6), rng.randint(1, 6)
        p = rng.random()
        board = [
            ["O" if rng.random() < p else "X" for _ in range(cols)] for _ in range(rows)
        ]
        expected = brute_solve(board)
        Solution().solve(board)
        assert board == expected
