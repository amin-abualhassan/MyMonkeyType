# ---
# id: lc.n-queens
# title: N-Queens
# kind: problem
# topics: [backtracking, recursion]
# patterns: [backtracking]
# structures: [set, matrix]
# difficulty: hard
# sources: [neetcode-150]
# leetcode: {id: 51, slug: n-queens}
# complexity: {time: "O(n!)", space: "O(n^2)"}
# prompt: Put n queens on an n x n chessboard so that no two of them share a row, a
#   column or a diagonal. Return every possible placement, each one written as n
#   strings in which 'Q' is a queen and '.' is an empty square.
# notes: One queen per row, so recurse on the row. A column is blocked by `c`, one
#   diagonal by `r + c` and the other by `r - c`; undo all three sets and the board
#   cell after each recursive call.
# ---
from typing import List


# @prefill-start
class Solution:
    def solveNQueens(self, n: int) -> List[List[str]]:
        # @prefill-end
        # @type-start
        col = set()
        pos_diag = set()
        neg_diag = set()
        board = [["."] * n for _ in range(n)]
        res = []

        def backtrack(r: int) -> None:
            if r == n:
                res.append(["".join(row) for row in board])
                return
            for c in range(n):
                if c in col or r + c in pos_diag or r - c in neg_diag:
                    continue
                col.add(c)
                pos_diag.add(r + c)
                neg_diag.add(r - c)
                board[r][c] = "Q"
                backtrack(r + 1)
                col.remove(c)
                pos_diag.remove(r + c)
                neg_diag.remove(r - c)
                board[r][c] = "."

        backtrack(0)
        return res


# @type-end


# @tests
def is_valid(board, n):
    if len(board) != n or any(len(row) != n for row in board):
        return False
    if any(row.count("Q") != 1 or set(row) - {"Q", "."} for row in board):
        return False
    queens = [(r, row.index("Q")) for r, row in enumerate(board)]
    cols = {c for _, c in queens}
    diags = {r + c for r, c in queens}
    anti = {r - c for r, c in queens}
    return len(cols) == len(diags) == len(anti) == n


def test_tiny_boards():
    s = Solution()
    assert s.solveNQueens(1) == [["Q"]]
    assert s.solveNQueens(2) == []
    assert s.solveNQueens(3) == []


def test_counts_and_validity():
    s = Solution()
    expected = {4: 2, 5: 10, 6: 4, 7: 40, 8: 92}
    for n, count in expected.items():
        boards = s.solveNQueens(n)
        assert len(boards) == count
        assert len({tuple(b) for b in boards}) == count
        assert all(is_valid(b, n) for b in boards)


def test_mirror_closed():
    s = Solution()
    boards = {tuple(b) for b in s.solveNQueens(6)}
    mirrored = {tuple(row[::-1] for row in b) for b in boards}
    assert boards == mirrored
