# ---
# id: drill.printing
# title: Printing and debugging
# kind: drill
# topics: [io, debugging]
# difficulty: easy
# notes: Getting values out to look at them, and input in fast. print options,
#   f-string debugging, repr, assert, and reading stdin.
# items:
#   - id: print-sep
#     title: print with sep
#     drill_type: write
#     difficulty: easy
#     prompt: Print `a`, `b` and `c` on one line separated by commas with no spaces,
#       using `sep`.
#     expect_stdout: "1,2,3\n"
#     notes: sep goes between the arguments (default one space); end goes after the last
#       one (default a newline).
#   - id: print-end
#     title: print with end
#     drill_type: write
#     difficulty: easy
#     prompt: Print every number of `nums` on one line, each followed by a single space,
#       using `end` in a loop.
#     expect_stdout: "3 1 2 "
#     notes: end replaces the newline print adds, so this output ends in a space and no
#       newline.
#   - id: print-unpack
#     title: Print a list without brackets
#     drill_type: write
#     difficulty: easy
#     prompt: Print the values of `nums` on one line, separated by spaces, with one
#       `print` call and no `join`.
#     expect_stdout: "3 1 2\n"
#     notes: The star passes each value as its own argument, so print converts them and
#       puts sep between them.
#   - id: print-join
#     title: Loop with end to one joined print
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite as one `print` call that joins the numbers with commas.
#       ```python
#       for i, x in enumerate(nums):
#           print(x, end="," if i < len(nums) - 1 else "\n")
#       ```
#     expect_stdout: "3,1,2\n"
#     notes: join only takes strings, so convert the ints first; one call instead of a
#       separator decision per item.
#   - id: fstring-debug
#     title: Self-documenting f-string
#     drill_type: write
#     difficulty: easy
#     prompt: Print `x` together with its name for debugging, using the self-documenting
#       f-string form.
#     expect_stdout: "x=42\n"
#     notes: An = after the expression prints the expression's text, an equals sign and
#       the value (Python 3.8+).
#   - id: fstring-debug-repr
#     title: What the = form shows for a string
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this f-string evaluate to?
#       ```python
#       name = "ada"
#       f"{name=}"
#       ```
#     expect: "\"name='ada'\""
#     notes: The = form shows the value's repr, so a string keeps its quotes; the result
#       holds single quotes, so Python writes it in double quotes.
#   - id: fstring-format
#     title: Fixed decimals in an f-string
#     drill_type: write
#     difficulty: medium
#     prompt: Print `ratio` rounded to two decimal places with an f-string format spec.
#     expect_stdout: "0.67\n"
#     notes: The spec after the colon, .2f, is fixed point with two decimals; it also pads,
#       so 0.5 prints as 0.50.
#   - id: grid-rows
#     title: Print a grid row by row
#     drill_type: write
#     difficulty: easy
#     prompt: Print `grid` one row per line, with the numbers of each row separated by
#       spaces.
#     expect_stdout: "1 2 3\n4 5 6\n"
#     notes: Printing the whole list puts it on one line with brackets; a line per row
#       shows the grid's shape.
#   - id: grid-chars
#     title: Print a character grid
#     drill_type: write
#     difficulty: easy
#     prompt: Print the character grid `board` one row per line, with nothing between the
#       characters.
#     expect_stdout: "#.\n.#\n"
#     notes: Joining with an empty string glues each row's characters back into one
#       string.
#   - id: repr-vs-str
#     title: str versus repr
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       s = "1"
#       [str(s), repr(s)]
#       ```
#     expect: "['1', \"'1'\"]"
#     notes: str is the text itself; repr is code that rebuilds the value, quotes
#       included. Containers show their items with repr.
#   - id: repr-fstring
#     title: repr inside an f-string
#     drill_type: write
#     difficulty: medium
#     prompt: Print the repr of `s` (quotes visible, so the trailing space shows) using
#       an f-string conversion.
#     expect_stdout: "'hi '\n"
#     notes: The !r conversion calls repr, which exposes stray whitespace and tells "1"
#       apart from 1.
#   - id: assert-tuple
#     title: An assert that never fires
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       This assert never fires, even when `b` is 0. Fix it.
#       ```python
#       def safe_div(a: int, b: int) -> float:
#           assert (b != 0, "b must not be 0")
#           return a / b
#       ```
#     check: 'safe_div(6, 3) == 2.0 and error_of(safe_div, 1, 0) == "AssertionError: b
#       must not be 0"'
#     notes: The parentheses build one non-empty tuple, which is always true; write the
#       condition, a comma, then the message.
#   - id: assert-message
#     title: assert with a message
#     drill_type: write
#     difficulty: medium
#     prompt: Write `check_grid(grid)` that asserts every row is as long as the first
#       one, with the message `"ragged"`.
#     check: 'check_grid([[1, 2], [3, 4]]) is None and check_grid([[5]]) is None and
#       error_of(check_grid, [[1, 2], [3]]) == "AssertionError: ragged" and
#       error_of(check_grid, [[1], [2, 3]]) == "AssertionError: ragged"'
#     notes: A false condition raises AssertionError with the message; python -O strips
#       asserts, so they check your own invariants, never user input.
#   - id: stdin-read-all
#     title: Read all of stdin at once
#     drill_type: write
#     difficulty: medium
#     prompt: Read all of `sys.stdin` into tokens `data` in one call, then take the count
#       `n` from the first token and the next n tokens as ints `nums`.
#     check: "data == ['3', '10', '20', '30', '99'] and n == 3 and nums == [10, 20, 30]"
#     notes: One read() is the fastest way in; split() with no argument splits on any
#       whitespace, newlines included.
#   - id: stdin-readline
#     title: Fast line reads with sys.stdin.readline
#     drill_type: write
#     difficulty: medium
#     prompt: Bind `input` to `sys.stdin.readline`, then read `n` from the first line and
#       the next n lines as lists of ints `rows`.
#     check: 'n == 2 and rows == [[1, 2], [3, 4]] and input() == "5 6\n"'
#     notes: readline keeps the newline, but int() and split() ignore it; far faster than
#       the built-in input() on big inputs.
#   - id: input-split-map
#     title: Ints from input() lines
#     drill_type: write
#     difficulty: easy
#     prompt: Using `input()`, `split` and `map`, read `n` and `k` from the first line,
#       then the second line as a list of ints `nums`.
#     check: "(n, k) == (3, 2) and nums == [5, 1, 4]"
#     notes: split() gives strings; map(int, ...) converts each, and unpacking takes
#       exactly two values.
# ---
import io
import sys


def error_of(f, *args) -> str | None:
    try:
        f(*args)
    except Exception as ex:
        return f"{type(ex).__name__}: {ex}"
    return None


# @item print-sep
# @setup
a, b, c = 1, 2, 3
# @answer
print(a, b, c, sep=",")

# @item print-end
# @setup
nums = [3, 1, 2]
# @answer
for x in nums:
    print(x, end=" ")

# @item print-unpack
# @setup
nums = [3, 1, 2]
# @answer
print(*nums)

# @item print-join
# @setup
nums = [3, 1, 2]
# @answer
print(",".join(map(str, nums)))
# @alt
print(",".join(str(x) for x in nums))

# @item fstring-debug
# @setup
x = 42
# @answer
print(f"{x=}")

# @item fstring-debug-repr
"name='ada'"

# @item fstring-format
# @setup
ratio = 2 / 3
# @answer
print(f"{ratio:.2f}")

# @item grid-rows
# @setup
grid = [[1, 2, 3], [4, 5, 6]]
# @answer
for row in grid:
    print(*row)
# @alt
for row in grid:
    print(" ".join(map(str, row)))

# @item grid-chars
# @setup
board = [["#", "."], [".", "#"]]
# @answer
for row in board:
    print("".join(row))
# @alt
for row in board:
    print(*row, sep="")

# @item repr-vs-str
["1", "'1'"]

# @item repr-fstring
# @setup
s = "hi "
# @answer
print(f"{s!r}")


# @item assert-tuple
def safe_div(a: int, b: int) -> float:
    assert b != 0, "b must not be 0"
    return a / b


# @item assert-message
def check_grid(grid: list[list[int]]) -> None:
    assert all(len(row) == len(grid[0]) for row in grid), "ragged"


# @item stdin-read-all
# @setup
sys.stdin = io.StringIO("3\n10 20 30\n99\n")
# @answer
data = sys.stdin.read().split()
n = int(data[0])
nums = list(map(int, data[1 : n + 1]))
# @alt
data = sys.stdin.read().split()
n = int(data[0])
nums = [int(t) for t in data[1 : n + 1]]

# @item stdin-readline
# @setup
sys.stdin = io.StringIO("2\n1 2\n3 4\n5 6\n")
# @answer
input = sys.stdin.readline
n = int(input())
rows = [list(map(int, input().split())) for _ in range(n)]
# @alt
input = sys.stdin.readline
n = int(input())
rows = [[int(t) for t in input().split()] for _ in range(n)]

# @item input-split-map
# @setup
sys.stdin = io.StringIO("3 2\n5 1 4\n")
# @answer
n, k = map(int, input().split())
nums = list(map(int, input().split()))

# @tests
