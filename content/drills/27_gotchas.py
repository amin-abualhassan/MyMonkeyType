# ---
# id: drill.gotchas
# title: Gotchas
# kind: drill
# topics: [mutability, copying]
# difficulty: medium
# notes: Python traps that break interview code. Predict first, then fix.
# items:
#   - id: shared-rows
#     title: Grid rows that are separate lists
#     drill_type: write
#     difficulty: easy
#     prompt: Build a 3 x 4 grid of zeros whose rows are separate lists, so setting
#       `grid[0][0] = 1` changes one row only.
#     check: len(grid) == 3 and grid[0] is not grid[1] and grid[2] == [0] * 4
#     notes: "`[[0] * 4] * 3` repeats one row object three times: every row is the
#       same list."
#   - id: deep-copy
#     title: Independent copy of a nested list
#     drill_type: write
#     prompt: Make `b` an independent copy of the nested list `a`, so changing
#       `b[0][0]` leaves `a` alone.
#     check: b == a and b is not a and b[0] is not a[0]
#     notes: "`a[:]` and `list(a)` copy only the outer list; the rows stay shared."
#   - id: floor-negative
#     title: Floor division of a negative number
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       -7 // 2
#       ```
#     expect: "-4"
#     notes: "`//` floors toward negative infinity; `int(-7 / 2)` truncates to -3."
#   - id: sort-returns-none
#     title: What list.sort() returns
#     drill_type: predict
#     difficulty: easy
#     prompt: |-
#       What is `result` after this runs?
#       ```python
#       nums = [3, 1, 2]
#       result = nums.sort()
#       result
#       ```
#     expect: "None"
#     notes: "`sort()` sorts in place and returns None; `sorted(nums)` returns a new list."
#   - id: mutable-default
#     title: Mutable default argument
#     drill_type: fix
#     prompt: |-
#       Each call should start from an empty list, but the second call
#       returns `[1, 2]`. Fix it.
#       ```python
#       def append_to(x, acc=[]):
#           acc.append(x)
#           return acc
#       ```
#     check: append_to(1) == [1] and append_to(2) == [2] and append_to(3, [0]) == [0, 3]
#     notes: A default is built once, when `def` runs; use None and make the list
#       inside.
#   - id: remove-while-iterating
#     title: Removing items while looping over them
#     drill_type: fix
#     prompt: |-
#       This should drop the even numbers, but it skips some. Fix it with one line.
#       ```python
#       for x in nums:
#           if x % 2 == 0:
#               nums.remove(x)
#       ```
#     check: nums == [1, 3]
#     notes: Removing shifts the later items left, so the loop jumps over the next
#       one. Build a new list instead.
#   - id: loop-to-comprehension
#     title: Loop to list comprehension
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite this loop as one list comprehension that builds `res`.
#       ```python
#       res = []
#       for x in nums:
#           if x > 0:
#               res.append(x * x)
#       ```
#     check: res == [9, 1, 4]
#     notes: The `if` filter goes last; the expression comes first.
#   - id: comprehension-to-map
#     title: Comprehension to map
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite with `map` instead of the comprehension.
#       ```python
#       lengths = [len(w) for w in words]
#       ```
#     check: lengths == [1, 2, 3]
#     notes: "`map` returns an iterator in Python 3: wrap it in `list(...)`."
# ---
import copy

# @item shared-rows
grid = [[0] * 4 for _ in range(3)]

# @item deep-copy
# @setup
a = [[1, 2], [3, 4]]
# @answer
b = copy.deepcopy(a)
# @alt
b = [row[:] for row in a]

# @item floor-negative
-4

# @item sort-returns-none
None


# @item mutable-default
def append_to(x, acc=None):
    if acc is None:
        acc = []
    acc.append(x)
    return acc


# @item remove-while-iterating
# @setup
nums = [2, 4, 1, 6, 3]
# @answer
nums = [x for x in nums if x % 2 != 0]
# @alt
nums[:] = [x for x in nums if x % 2 != 0]

# @item loop-to-comprehension
# @setup
nums = [3, -1, 0, 1, 2]
# @answer
res = [x * x for x in nums if x > 0]

# @item comprehension-to-map
# @setup
words = ["a", "bb", "ccc"]
# @answer
lengths = list(map(len, words))
# @alt
lengths = list(map(lambda w: len(w), words))

# @tests
