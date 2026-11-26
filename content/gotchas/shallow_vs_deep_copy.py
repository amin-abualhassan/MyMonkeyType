# ---
# id: gotcha.shallow-vs-deep-copy
# title: Copy nested lists deeply, not shallowly
# kind: gotcha
# topics: [copying, mutability]
# structures: [list, matrix]
# difficulty: easy
# sources: [core]
# tags: [deepcopy, backtracking]
# prompt: Save two independent copies of a 2-D board, one with copy.deepcopy and one
#   by copying each row, then change a cell of the original.
# notes: list(x), x[:], x.copy() and copy.copy(x) copy only the outer list; the rows
#   are still shared, so a change to board[r][c] shows in the copy. Use
#   copy.deepcopy, or [row[:] for row in board] for a list of flat lists.
# related: [gotcha.grid-aliasing]
# ---
import copy

board = [[".", "."], [".", "."]]

# @type-start
saved = copy.deepcopy(board)
rows_copy = [row[:] for row in board]
board[0][0] = "Q"
# @type-end


# @tests
def test_copies_are_independent():
    assert board[0][0] == "Q"
    assert saved == [[".", "."], [".", "."]]
    assert rows_copy == [[".", "."], [".", "."]]
    assert all(a is not b for a, b in zip(rows_copy, board))


def test_the_trap_it_avoids():
    grid = [[0, 0], [0, 0]]
    shallow = [list(grid), grid[:], grid.copy(), copy.copy(grid)]
    grid[1][1] = 7
    assert all(s[1][1] == 7 for s in shallow)
    grid.append([5, 5])
    assert all(len(s) == 2 for s in shallow)
