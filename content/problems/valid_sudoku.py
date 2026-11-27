# ---
# id: lc.valid-sudoku
# title: Valid Sudoku
# kind: problem
# topics: [matrix, hashing]
# patterns: [hashing]
# structures: [set, defaultdict, matrix]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 36, slug: valid-sudoku}
# complexity: {time: "O(1): 81 cells", space: "O(1): 81 cells"}
# prompt: A 9x9 sudoku board is partly filled: each cell holds a digit '1'-'9' or '.'
#   for empty. Check only the filled cells: no digit may appear twice in a row, in a
#   column or in one of the nine 3x3 boxes. Whether the puzzle can be solved does not
#   matter.
# notes: One pass with a set per row, column and box; the box of cell (r, c) is
#   (r // 3, c // 3). Skip empty cells.
# ---
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def isValidSudoku(self, board: List[List[str]]) -> bool:
        # @prefill-end
        # @type-start
        rows = defaultdict(set)
        cols = defaultdict(set)
        boxes = defaultdict(set)
        for r in range(9):
            for c in range(9):
                val = board[r][c]
                if val == ".":
                    continue
                box = (r // 3, c // 3)  # @blank
                if val in rows[r] or val in cols[c] or val in boxes[box]:
                    return False
                rows[r].add(val)
                cols[c].add(val)
                boxes[box].add(val)
        return True


# @type-end


# @tests
def empty_board():
    return [["."] * 9 for _ in range(9)]


def solved_board(perm):
    return [[perm[(3 * (r % 3) + r // 3 + c) % 9] for c in range(9)] for r in range(9)]


def brute_is_valid_sudoku(board):
    units = []
    for i in range(9):
        units.append([board[i][j] for j in range(9)])
        units.append([board[j][i] for j in range(9)])
    for br in range(0, 9, 3):
        for bc in range(0, 9, 3):
            units.append(
                [board[r][c] for r in range(br, br + 3) for c in range(bc, bc + 3)]
            )
    for unit in units:
        digits = [v for v in unit if v != "."]
        if len(digits) != len(set(digits)):
            return False
    return True


def test_full_and_empty():
    s = Solution()
    assert s.isValidSudoku(solved_board(list("123456789"))) is True
    assert s.isValidSudoku(empty_board()) is True


def test_conflicts():
    s = Solution()
    board = empty_board()
    board[2][1] = "4"
    board[2][7] = "4"
    assert s.isValidSudoku(board) is False
    board = empty_board()
    board[0][5] = "9"
    board[8][5] = "9"
    assert s.isValidSudoku(board) is False
    board = empty_board()
    board[3][3] = "1"
    board[5][4] = "1"
    assert s.isValidSudoku(board) is False


def test_same_digit_in_different_units():
    s = Solution()
    board = empty_board()
    board[0][3] = "7"
    board[3][0] = "7"
    board[4][4] = "7"
    assert s.isValidSudoku(board) is True
    board = empty_board()
    board[0][2] = "5"
    board[1][3] = "5"
    assert s.isValidSudoku(board) is True


def test_random_against_brute():
    rng = random.Random(36)
    for _ in range(300):
        board = solved_board(rng.sample("123456789", 9))
        keep = rng.random()
        for r in range(9):
            for c in range(9):
                if rng.random() > keep:
                    board[r][c] = "."
        for _ in range(rng.randint(0, 2)):
            board[rng.randrange(9)][rng.randrange(9)] = rng.choice("123456789.")
        assert Solution().isValidSudoku(board) == brute_is_valid_sudoku(board)
