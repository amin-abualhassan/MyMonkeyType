# ---
# id: gotcha.grid-aliasing
# title: Build a 2-D grid without aliased rows
# kind: gotcha
# topics: [matrix, mutability]
# structures: [matrix, list]
# difficulty: easy
# sources: [core]
# notes: [[0] * cols] * rows repeats ONE row object, so writing grid[0][0] changes
#   every row. Build each row separately in a comprehension.
# ---
rows, cols = 3, 4

# @type-start
grid = [[0] * cols for _ in range(rows)]
grid[0][0] = 1
# @type-end


# @tests
def test_rows_are_independent():
    assert grid[0][0] == 1
    assert all(grid[r][0] == 0 for r in range(1, rows))
    assert len({id(row) for row in grid}) == rows


def test_the_trap_it_avoids():
    bad = [[0] * cols] * rows
    bad[0][0] = 1
    assert all(row[0] == 1 for row in bad)
