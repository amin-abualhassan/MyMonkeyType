# ---
# id: py.grids-bits
# title: 2-D grids and bit tricks
# kind: idiom
# topics: [grid, matrix]
# structures: [grid, matrix]
# difficulty: easy
# sources: [core]
# items:
#   - id: grid
#     title: Build a 2-D grid and scan it with enumerate
#     related: [gotcha.grid-aliasing]
#     notes: Build the rows in a comprehension, because [[0] * cols] * rows repeats one
#       row object. enumerate gives the index and the value together.
#   - id: transpose-rotate
#     title: Transpose and rotate a grid with zip(*grid)
#     difficulty: medium
#     notes: zip(*grid) yields the columns as tuples, so wrap each in list(). Clockwise is
#       reverse the rows then transpose; counterclockwise is transpose then reverse the
#       rows. Works for non-square grids too.
#   - id: bits
#     title: Count, isolate, test, set and clear bits
#     topics: [bit]
#     patterns: [bit-manip]
#     structures: [bitset]
#     tags: [python-3.10]
#     notes: x & -x isolates the lowest set bit and x & (x - 1) clears it (0 means a power
#       of two). Test bit i with (x >> i) & 1, set it with x | (1 << i) and clear it
#       with x & ~(1 << i). int.bit_count() needs Python 3.10+.
# ---
rows, cols = 3, 4
matrix = [[1, 2, 3], [4, 5, 6]]
x = 0b10110
i = 3

# @item grid
grid = [[0] * cols for _ in range(rows)]
grid[2][1] = 9
start = None
for r, row in enumerate(grid):
    for c, val in enumerate(row):
        if val == 9:
            start = (r, c)

# @item transpose-rotate
transposed = [list(col) for col in zip(*matrix)]
cw = [list(row) for row in zip(*matrix[::-1])]
ccw = [list(col) for col in zip(*matrix)][::-1]

# @item bits
ones = x.bit_count()
low = x & -x
without_low = x & (x - 1)
is_set = (x >> i) & 1
with_bit = x | (1 << i)
cleared = x & ~(1 << i)


# @tests
def test_grid():
    assert start == (2, 1)
    assert len(grid) == rows and all(len(row) == cols for row in grid)
    assert sum(map(sum, grid)) == 9
    assert len({id(row) for row in grid}) == rows


def test_transpose_rotate():
    assert transposed == [[1, 4], [2, 5], [3, 6]]
    assert cw == [[4, 1], [5, 2], [6, 3]]
    assert ccw == [[3, 6], [2, 5], [1, 4]]
    assert matrix == [[1, 2, 3], [4, 5, 6]]
    assert [list(col) for col in zip(*[])] == []


def test_bits():
    assert ones == 3 and bin(x).count("1") == 3
    assert low == 0b10
    assert without_low == 0b10100
    assert is_set == 0
    assert with_bit == 0b11110
    assert cleared == x
    assert with_bit & ~(1 << i) == x
    assert 16 & 15 == 0 and 12 & 11 != 0
    assert (0).bit_count() == 0 and 0 & -0 == 0
