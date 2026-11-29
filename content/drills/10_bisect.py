# ---
# id: drill.bisect
# title: bisect and binary search
# kind: drill
# topics: [searching, sorting]
# patterns: [binary-search]
# structures: [array]
# difficulty: medium
# notes: bisect_left lands before a run of equal values and bisect_right after it.
#   Hand-written loops use lo, hi, mid with while lo < hi and hi = mid.
# items:
#   - id: first-at-least
#     title: First index with a value >= x
#     drill_type: write
#     difficulty: easy
#     prompt: Find the index of the first value in sorted `arr` that is at least `x`,
#       with one `bisect` call.
#     expect: "2"
#     notes: bisect_left is the leftmost insertion point, the first index with
#       arr[i] >= x (len(arr) if there is none); O(log n).
#   - id: first-greater
#     title: First index with a value > x
#     drill_type: write
#     difficulty: easy
#     prompt: Find the index of the first value in sorted `arr` that is greater than
#       `x`, with one `bisect` call.
#     expect: "4"
#     notes: bisect_right (alias bisect) is the rightmost insertion point, just past
#       every value equal to x.
#   - id: left-right-duplicates
#     title: bisect_left and bisect_right on duplicates
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       arr = [10, 20, 20, 20, 30]
#       (bisect_left(arr, 20), bisect_right(arr, 20), bisect_left(arr, 25))
#       ```
#     expect: "(1, 4, 4)"
#     notes: On a run of equal values left lands before the run and right after it;
#       for a missing value both give the same index.
#   - id: count-value
#     title: Count a value in O(log n)
#     drill_type: write
#     difficulty: medium
#     prompt: Count how many times `x` appears in sorted `arr` in O(log n), in one
#       expression.
#     expect: "4"
#     notes: The run of x spans bisect_left to bisect_right; arr.count(x) would be
#       O(n).
#   - id: count-range
#     title: Count the values in a closed range
#     drill_type: write
#     difficulty: medium
#     prompt: Count the values `v` of sorted `arr` with `low <= v <= high` in one
#       expression with bisect.
#     expect: "4"
#     notes: bisect_right on the upper end keeps values equal to high, bisect_left on
#       the lower end keeps values equal to low.
#   - id: last-at-most
#     title: Last index with a value <= x
#     drill_type: write
#     difficulty: medium
#     prompt: Find the index of the last value in sorted `arr` that is at most `x` (-1
#       if there is none), with one `bisect` call.
#     expect: "2"
#     notes: Everything before bisect_right is <= x, so the last such value sits one
#       to the left (the floor lookup of time-keyed stores).
#   - id: linear-to-bisect
#     title: Linear scan to bisect
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite this scan in O(log n) with one `bisect` call.
#       ```python
#       i = 0
#       while i < len(arr) and arr[i] < x:
#           i += 1
#       ```
#     check: "i == 2 and arr == [1, 2, 4, 4, 7]"
#     notes: The scan stops at the first value >= x, which is exactly bisect_left.
#   - id: insort
#     title: Insert into a sorted list
#     drill_type: write
#     difficulty: easy
#     prompt: Insert `x` into sorted `arr` so it stays sorted, with one call.
#     check: "arr == [1, 4, 5, 6, 6, 9]"
#     notes: insort finds the spot in O(log n) but shifts the list in O(n).
#   - id: insort-key
#     title: insort with key=
#     drill_type: write
#     difficulty: medium
#     tags: [python-3.10]
#     prompt: Insert `new` into `people`, kept sorted by age (the second field), with
#       `insort` and `key=` (Python 3.10+).
#     check: "people == [('ann', 25), ('bob', 31), ('dee', 33), ('cy', 40)]"
#     notes: Without key= the tuples would compare by name first. insort applies the
#       key to the item it inserts.
#   - id: bisect-key-fix
#     title: bisect with key= wants the key value
#     drill_type: fix
#     difficulty: hard
#     tags: [python-3.10]
#     prompt: |-
#       This should find the first person aged at least `age`, but it raises
#       `TypeError`. Fix it.
#       ```python
#       i = bisect_left(people, ("?", age), key=lambda p: p[1])
#       ```
#     check: "i == 1"
#     notes: With key=, bisect compares key(item) to x, so x is the key value itself;
#       only insort applies the key to what you pass.
#   - id: contains-fix
#     title: Membership test after bisect_left
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should say whether `x` is in sorted `arr`, but it crashes when `x` is
#       bigger than every value. Fix it.
#       ```python
#       def contains(arr: list[int], x: int) -> bool:
#           i = bisect_left(arr, x)
#           return arr[i] == x
#       ```
#     check: "contains([2, 4, 6], 4) and contains([2, 4, 6], 6)
#       and not contains([2, 4, 6], 5) and not contains([2, 4, 6], 7)
#       and not contains([2, 4, 6], 1) and not contains([], 3)"
#     notes: bisect_left can return len(arr); check the index before reading arr[i].
#   - id: lower-bound-loop
#     title: Hand-written lower bound
#     drill_type: write
#     difficulty: medium
#     prompt: Write `lower_bound(nums, target)` by hand with `lo, hi, mid` on the
#       half-open range, returning the first index with `nums[i] >= target`.
#     check: "within(lambda: [lower_bound([1, 3, 3, 5], t) for t in range(7)]
#       == [0, 0, 1, 1, 3, 3, 4] and lower_bound([], 2) == 0)"
#     notes: hi = len(nums) and while lo < hi; when nums[mid] is big enough keep it
#       with hi = mid, else lo = mid + 1. The answer can be len(nums).
#   - id: first-true
#     title: Binary search on the answer
#     drill_type: write
#     difficulty: hard
#     patterns: [binary-search-on-answer]
#     prompt: Write `first_true(lo, hi, ok)` returning the smallest `x` in `lo..hi`
#       with `ok(x)` true, where `ok` flips from False to True once and `ok(hi)` is
#       true.
#     check: "within(lambda: first_true(1, 10, lambda x: x >= 7) == 7
#       and first_true(1, 10, lambda x: True) == 1
#       and first_true(1, 10, lambda x: x >= 10) == 10
#       and first_true(0, 9, lambda x: x >= 2) == 2
#       and first_true(0, 100, lambda x: x * x >= 50) == 8
#       and first_true(5, 5, lambda x: True) == 5)"
#     notes: The skeleton behind minimum-capacity and minimum-speed problems; mid
#       rounds down, so hi = mid and lo = mid + 1 always shrink the range.
#   - id: search-matrix
#     title: Sorted matrix as one flat list
#     drill_type: write
#     difficulty: hard
#     topics: [searching, matrix]
#     prompt: Write `search_matrix(matrix, target)` for a matrix sorted row by row
#       (each row starts above the previous row's last value) with one binary search
#       over the flat indices, mapping `mid` to its row and column.
#     check: "within(lambda: all(search_matrix(matrix, v) for row in matrix for v in row)
#       and not any(search_matrix(matrix, v) for v in (0, 10, 21, 46))
#       and search_matrix([[5]], 5) and not search_matrix([[5]], 6)
#       and search_matrix([[1], [3], [5]], 3) and not search_matrix([[1], [3], [5]], 4))"
#     notes: Flat index i is row i // cols, column i % cols; O(log(rows * cols)).
# ---
import sys
from bisect import bisect_left, bisect_right, insort
from collections.abc import Callable


def within(test: Callable[[], bool], steps: int = 100_000) -> bool:
    # why: a mutated loop that never ends fails its check instead of hanging
    left = steps

    def tracer(frame, event, arg):
        nonlocal left
        left -= 1
        if left < 0:
            raise TimeoutError(f"no result within {steps} steps")
        return tracer

    old = sys.gettrace()
    sys.settrace(tracer)
    try:
        return test()
    finally:
        sys.settrace(old)


# @item first-at-least
# @setup
arr = [1, 3, 5, 5, 5, 8]
x = 5
# @answer
bisect_left(arr, x)

# @item first-greater
# @setup
arr = [2, 4, 4, 4, 7, 9]
x = 4
# @answer
bisect_right(arr, x)

# @item left-right-duplicates
(1, 4, 4)

# @item count-value
# @setup
arr = [1, 2, 2, 2, 2, 3, 5]
x = 2
# @answer
bisect_right(arr, x) - bisect_left(arr, x)

# @item count-range
# @setup
arr = [1, 3, 4, 4, 6, 8, 9]
low, high = 4, 8
# @answer
bisect_right(arr, high) - bisect_left(arr, low)

# @item last-at-most
# @setup
arr = [2, 5, 5, 8]
x = 5
# @answer
bisect_right(arr, x) - 1

# @item linear-to-bisect
# @setup
arr = [1, 2, 4, 4, 7]
x = 4
# @answer
i = bisect_left(arr, x)

# @item insort
# @setup
arr = [1, 4, 6, 6, 9]
x = 5
# @answer
insort(arr, x)

# @item insort-key
# @setup
people = [("ann", 25), ("bob", 31), ("cy", 40)]
new = ("dee", 33)
# @answer
insort(people, new, key=lambda p: p[1])

# @item bisect-key-fix
# @setup
people = [("ann", 25), ("bob", 31), ("cy", 31), ("dee", 40)]
age = 31
# @answer
i = bisect_left(people, age, key=lambda p: p[1])


# @item contains-fix
def contains(arr: list[int], x: int) -> bool:
    i = bisect_left(arr, x)
    return i < len(arr) and arr[i] == x


# @item lower-bound-loop
def lower_bound(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo


# @alt
def lower_bound(nums, target):
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo


# @item first-true
def first_true(lo: int, hi: int, ok: Callable[[int], bool]) -> int:
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo


# @alt
def first_true(lo, hi, ok):
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid
        else:
            lo = mid + 1
    return lo


# @item search-matrix
# @setup
matrix = [[1, 4, 7, 9], [12, 15, 20, 23], [30, 31, 40, 45]]


# @answer
def search_matrix(matrix: list[list[int]], target: int) -> bool:
    rows, cols = len(matrix), len(matrix[0])
    lo, hi = 0, rows * cols - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        val = matrix[mid // cols][mid % cols]
        if val == target:
            return True
        if val < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False


# @alt
def search_matrix(matrix, target):
    rows, cols = len(matrix), len(matrix[0])
    lo, hi = 0, rows * cols - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        val = matrix[mid // cols][mid % cols]
        if val == target:
            return True
        if val < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False


# @alt
def search_matrix(matrix: list[list[int]], target: int) -> bool:
    rows, cols = len(matrix), len(matrix[0])
    lo, hi = 0, rows * cols - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        r, c = divmod(mid, cols)
        val = matrix[r][c]
        if val == target:
            return True
        if val < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return False


# @tests
