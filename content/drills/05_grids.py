# ---
# id: drill.grids
# title: Grids and matrices
# kind: drill
# topics: [grid, matrix]
# structures: [grid, matrix]
# difficulty: medium
# notes: Building, sizing, walking, copying and rotating 2-D grids, with the house
#   names grid, rows, cols, r, c, dirs, nr, nc.
# items:
#   - id: zero-grid-set
#     title: 3 x 4 grid of zeros, set one cell
#     drill_type: write
#     difficulty: easy
#     prompt: Build a 3 x 4 grid of zeros, then set row 1, column 2 to `7`.
#     check: "grid == [[0, 0, 0, 0], [0, 0, 7, 0], [0, 0, 0, 0]]"
#     tags: [seed]
#     notes: "`[[0] * 4] * 3` repeats one row object three times, so the assignment
#       would change every row."
#   - id: grid-dims
#     title: Rows and columns of a grid
#     drill_type: write
#     difficulty: easy
#     prompt: Store the number of rows and columns of `grid` in `rows` and `cols`, in
#       one line.
#     check: "rows == 3 and cols == 4 and rerun(grid=[[1, 2]]).cols == 2"
#     tags: [seed]
#     notes: "`len(grid[0])` assumes at least one row; return early with `if not grid`
#       when the grid can be empty."
#   - id: shared-row-trap
#     title: Multiplying a list of rows
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       grid = [[0] * 3] * 2
#       grid[0][1] = 5
#       grid
#       ```
#     expect: "[[0, 5, 0], [0, 5, 0]]"
#     notes: Multiplying the outer list copies references, so both rows are the same
#       list object.
#   - id: neighbours-in-bounds
#     title: In-bounds neighbours with dirs
#     drill_type: write
#     difficulty: medium
#     prompt: Append to `res` the value of each in-bounds neighbour of `(r, c)`, in
#       `dirs` order.
#     check: "res == [2, 3]"
#     notes: Check the bounds before indexing; a negative index would silently wrap to
#       the other side of the grid.
#   - id: transpose
#     title: Transpose with zip
#     drill_type: write
#     difficulty: easy
#     prompt: Transpose `grid` into `transposed`, a list of lists, using `zip`.
#     check: "transposed == [[1, 4], [2, 5], [3, 6]] and grid == [[1, 2, 3], [4, 5, 6]]"
#     notes: "`zip(*grid)` passes each row as an argument and yields the columns as
#       tuples; wrap each one in `list`."
#   - id: zip-gives-tuples
#     title: What zip(*grid) yields
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       grid = [[1, 2], [3, 4], [5, 6]]
#       list(zip(*grid))
#       ```
#     expect: "[(1, 3, 5), (2, 4, 6)]"
#     notes: "`zip` yields tuples, not lists, and stops at the shortest row of a ragged
#       grid."
#   - id: rotate-clockwise
#     title: Rotate 90 degrees clockwise
#     drill_type: write
#     difficulty: medium
#     prompt: Rotate `grid` 90 degrees clockwise into `cw`, a new list of lists, using
#       `zip`.
#     check: "cw == [[4, 1], [5, 2], [6, 3]] and grid == [[1, 2, 3], [4, 5, 6]]"
#     notes: Clockwise is reverse the rows, then transpose; it works for non-square
#       grids too.
#   - id: rotate-anticlockwise
#     title: Rotate 90 degrees anticlockwise
#     drill_type: write
#     difficulty: hard
#     prompt: Rotate `grid` 90 degrees anticlockwise into `ccw`, a new list of lists,
#       using `zip`.
#     check: "ccw == [[3, 6], [2, 5], [1, 4]] and grid == [[1, 2, 3], [4, 5, 6]]"
#     notes: Anticlockwise is transpose, then reverse the rows (or reverse each row,
#       then transpose).
#   - id: main-diagonal
#     title: Main diagonal
#     drill_type: write
#     difficulty: easy
#     prompt: With a comprehension, list the main diagonal of the square `grid`, from
#       top left to bottom right.
#     expect: "[1, 5, 9]"
#     notes: Main-diagonal cells have r == c; one pass, O(n).
#   - id: anti-diagonal
#     title: Anti-diagonal
#     drill_type: write
#     difficulty: medium
#     prompt: With a comprehension, list the anti-diagonal of the square `grid`, from
#       top right to bottom left.
#     expect: "[3, 5, 7]"
#     notes: Anti-diagonal cells have r + c == n - 1, so the column is n - 1 - i (or
#       ~i, which is -1 - i).
#   - id: flatten-fix
#     title: Flatten with a nested comprehension
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should flatten `grid` row by row into `flat`, but it raises NameError.
#       Fix it.
#       ```python
#       flat = [x for x in row for row in grid]
#       ```
#     check: "flat == [1, 2, 3, 4, 5, 6] and grid == [[1, 2], [3, 4], [5, 6]]"
#     notes: "The `for` clauses read in the same order as nested loops: the outer loop
#       comes first."
#   - id: copy-rows
#     title: Copy a grid without sharing rows
#     drill_type: write
#     difficulty: easy
#     prompt: Make `new`, a copy of `grid` that shares no row with it, so changing a
#       cell of `new` leaves `grid` alone.
#     check: "new == [[1, 2], [3, 4]] and new is not grid and new[0] is not grid[0] and
#       new[1] is not grid[1]"
#     notes: "`grid[:]` and `list(grid)` copy only the outer list; every row needs its
#       own copy."
#   - id: visited-grid
#     title: Visited grid
#     drill_type: write
#     difficulty: easy
#     prompt: Make `seen`, a `rows` x `cols` grid of `False`, then mark `(r, c)` as
#       visited.
#     check: "seen == [[False] * 4, [False] * 4, [False, True, False, False]]"
#     notes: Build the rows in a comprehension; `[[False] * cols] * rows` would mark the
#       cell in every row.
#   - id: grid-from-strings
#     title: Grid of ints from strings
#     drill_type: write
#     difficulty: medium
#     prompt: Turn `lines` into `grid`, a list of rows of ints, one int per character.
#     check: "grid == [[1, 0, 1], [0, 1, 1]] and lines == ['101', '011']"
#     notes: A string iterates over its characters, so each line converts char by
#       char.
#   - id: column-sums
#     title: Column sums with zip
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite this in one line, with `zip` over the columns.
#       ```python
#       sums = [0] * len(grid[0])
#       for row in grid:
#           for c in range(len(row)):
#               sums[c] += row[c]
#       ```
#     check: "sums == [5, 7, 9] and grid == [[1, 2, 3], [4, 5, 6]]"
#     notes: "`zip(*grid)` yields the columns, so each column sum is `sum(col)`."
#   - id: spiral-walk
#     title: Spiral order by turning at walls
#     drill_type: write
#     difficulty: hard
#     prompt: Walk `grid` in spiral order into `res`, stepping along `dirs[d]` and
#       turning clockwise when the next cell is off the grid or already in `seen`.
#     check: "res == [1, 2, 3, 4, 8, 12, 11, 10, 9, 5, 6, 7]"
#     notes: "`dirs` is in clockwise order, so `(d + 1) % 4` turns right; `rows * cols`
#       steps visit every cell once."
# ---
import copy

# @item zero-grid-set
grid = [[0] * 4 for _ in range(3)]
grid[1][2] = 7

# @item grid-dims
# @setup
grid = [[0, 0, 0, 0], [0, 0, 7, 0], [0, 0, 0, 0]]
# @answer
rows, cols = len(grid), len(grid[0])

# @item shared-row-trap
[[0, 5, 0], [0, 5, 0]]

# @item neighbours-in-bounds
# @setup
grid = [[1, 2], [3, 4]]
rows, cols = len(grid), len(grid[0])
dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
r, c = 1, 1
res = []
# @answer
for dr, dc in dirs:
    nr, nc = r + dr, c + dc
    if 0 <= nr < rows and 0 <= nc < cols:
        res.append(grid[nr][nc])

# @item transpose
# @setup
grid = [[1, 2, 3], [4, 5, 6]]
# @answer
transposed = [list(col) for col in zip(*grid)]
# @alt
transposed = list(map(list, zip(*grid)))

# @item zip-gives-tuples
[(1, 3, 5), (2, 4, 6)]

# @item rotate-clockwise
# @setup
grid = [[1, 2, 3], [4, 5, 6]]
# @answer
cw = [list(row) for row in zip(*grid[::-1])]
# @alt
cw = list(map(list, zip(*grid[::-1])))

# @item rotate-anticlockwise
# @setup
grid = [[1, 2, 3], [4, 5, 6]]
# @answer
ccw = [list(col) for col in zip(*grid)][::-1]
# @alt
ccw = list(map(list, zip(*grid)))[::-1]
# @alt
ccw = [list(col) for col in zip(*[row[::-1] for row in grid])]

# @item main-diagonal
# @setup
grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
n = len(grid)
# @answer
[grid[i][i] for i in range(n)]

# @item anti-diagonal
# @setup
grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
n = len(grid)
# @answer
[grid[i][n - 1 - i] for i in range(n)]
# @alt
[grid[i][~i] for i in range(n)]
# @alt
[grid[i][-1 - i] for i in range(n)]

# @item flatten-fix
# @setup
grid = [[1, 2], [3, 4], [5, 6]]
# @answer
flat = [x for row in grid for x in row]

# @item copy-rows
# @setup
grid = [[1, 2], [3, 4]]
# @answer
new = [row[:] for row in grid]
# @alt
new = [list(row) for row in grid]
# @alt
new = [row.copy() for row in grid]
# @alt
new = copy.deepcopy(grid)

# @item visited-grid
# @setup
rows, cols = 3, 4
r, c = 2, 1
# @answer
seen = [[False] * cols for _ in range(rows)]
seen[r][c] = True

# @item grid-from-strings
# @setup
lines = ["101", "011"]
# @answer
grid = [[int(ch) for ch in line] for line in lines]
# @alt
grid = [list(map(int, line)) for line in lines]

# @item column-sums
# @setup
grid = [[1, 2, 3], [4, 5, 6]]
# @answer
sums = [sum(col) for col in zip(*grid)]
# @alt
sums = list(map(sum, zip(*grid)))

# @item spiral-walk
# @setup
grid = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]
rows, cols = len(grid), len(grid[0])
dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
res, seen = [], set()
r = c = d = 0
# @answer
for _ in range(rows * cols):
    res.append(grid[r][c])
    seen.add((r, c))
    nr, nc = r + dirs[d][0], c + dirs[d][1]
    if not (0 <= nr < rows and 0 <= nc < cols) or (nr, nc) in seen:
        d = (d + 1) % 4
    r, c = r + dirs[d][0], c + dirs[d][1]

# @tests
