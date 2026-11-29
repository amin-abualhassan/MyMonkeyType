# ---
# id: drill.loops
# title: Loops and ranges
# kind: drill
# topics: [iteration, control-flow]
# difficulty: easy
# notes: range stops before its end; enumerate and zip beat index juggling; a loop's
#   else runs only when no break happened.
# items:
#   - id: countdown
#     title: Count down with range
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Loop printing 4, 3, 2, 1, 0 with `range`.
#     expect_stdout: "4\n3\n2\n1\n0\n"
#     notes: The stop is exclusive, so counting down to 0 needs a stop and a step of
#       -1 each.
#   - id: every-other-step
#     title: Every other number with a range step
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Every other number of `range(10)` as a list, using the `range` step.
#     expect: "[0, 2, 4, 6, 8]"
#     notes: range(start, stop, step) builds only the numbers you need.
#   - id: every-other-slice
#     title: Every other number with a slice
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Every other number of `range(10)` as a list, by slicing the list.
#     expect: "[0, 2, 4, 6, 8]"
#     notes: A slice step of 2 keeps indexes 0, 2, 4, ...; the list is built first,
#       then copied.
#   - id: backwards-with-index
#     title: Iterate backwards with the index
#     drill_type: write
#     difficulty: medium
#     prompt: Print each index and value of `nums` from the last element back to the
#       first, with a `range` that has a negative step.
#     expect_stdout: "2 9\n1 8\n0 7\n"
#     notes: Start at len(nums) - 1 and stop at -1 (exclusive) to include index 0;
#       reversed(range(len(nums))) walks the same indexes.
#   - id: inclusive-pairs
#     title: Pairs i < j with inclusive bounds
#     drill_type: write
#     difficulty: medium
#     prompt: Collect every pair `(i, j)` with `1 <= i < j <= n` into `pairs` with two
#       nested loops.
#     check: "pairs == [(1, 2), (1, 3), (1, 4), (2, 3), (2, 4), (3, 4)]"
#     notes: An inclusive end n is range(..., n + 1); starting j at i + 1 lists each
#       pair once, n(n - 1)/2 of them.
#   - id: enumerate-pairs
#     title: Index and value together
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Loop over `letters` getting the index `i` and the value `x` together,
#       and print them.
#     expect_stdout: "0 x\n1 y\n"
#     notes: enumerate yields (index, value) tuples, (0, 'x') then (1, 'y'); unpack
#       them in the for.
#   - id: enumerate-start
#     title: enumerate counting from 1
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite this loop with `enumerate`, counting from 1.
#       ```python
#       for i in range(len(lines)):
#           print(f"{i + 1}: {lines[i]}")
#       ```
#     expect_stdout: "1: alpha\n2: beta\n3: gamma\n"
#     notes: enumerate(xs, start=1) shifts only the count; the items are the same.
#   - id: zip-pairs
#     title: Pair two sequences
#     drill_type: write
#     difficulty: easy
#     tags: [seed]
#     prompt: Pair `s` with `nums` as a list of tuples.
#     expect: "[('a', 1), ('b', 2), ('c', 3)]"
#     notes: zip is lazy; wrap it in list() to see the pairs.
#   - id: zip-truncation
#     title: zip stops at the shortest input
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       names = ["ann", "bob", "cy"]
#       ages = [31, 25]
#       dict(zip(names, ages))
#       ```
#     expect: "{'ann': 31, 'bob': 25}"
#     notes: zip drops the extras of the longer input silently; zip(..., strict=True)
#       raises ValueError instead (3.10+).
#   - id: adjacent-pairs-zip
#     title: Adjacent pairs with zip and a slice
#     drill_type: write
#     difficulty: medium
#     tags: [seed]
#     prompt: Adjacent pairs of `a` as a list of tuples, with `zip` and a slice.
#     expect: "[(1, 2), (2, 3), (3, 4)]"
#     notes: a[1:] is one shorter, and zip stops at the shorter input, so the last
#       element is never paired with nothing.
#   - id: pairwise-diffs
#     title: Differences with pairwise
#     drill_type: write
#     difficulty: easy
#     topics: [iteration, itertools]
#     tags: [python-3.10]
#     prompt: Build `diffs`, each value of `a` minus the one before it, with one
#       comprehension over `pairwise` (Python 3.10+).
#     check: "diffs == [3, -2, 4] and a == [1, 4, 2, 6]"
#     notes: itertools.pairwise(a) yields the same pairs as zip(a, a[1:]) without
#       copying the list.
#   - id: break-continue
#     title: break and continue
#     drill_type: write
#     difficulty: medium
#     prompt: Add up the positive values of `nums` that come before the first 0 into
#       `total`, using `continue` to skip negatives and `break` at the 0.
#     check: "total == 12 and nums == [4, -2, 5, -1, 3, 0, 7, 8]"
#     notes: continue jumps to the next item, break leaves the loop; the values after
#       the 0 are never read.
#   - id: for-else
#     title: for with else
#     drill_type: write
#     difficulty: hard
#     prompt: Collect in `primes` each `n` of `nums` with no divisor `d` in `2..n-1`,
#       using `break` and an `else` on the inner `for`.
#     check: "primes == [2, 11, 17] and nums == [2, 4, 9, 11, 15, 17]"
#     notes: A loop's else runs only when the loop finished without break; it pairs
#       with the for, not the if.
#   - id: two-pointers-inward
#     title: Pointers moving inward
#     drill_type: write
#     difficulty: medium
#     tags: [seed]
#     patterns: [two-pointers]
#     prompt: Start pointers `l` and `r` at both ends of `t` and move them inward
#       while the characters match.
#     check: "l == r == 3"
#     notes: Guard with l < r first; without it the pointers cross and run off the
#       ends of a palindrome.
#   - id: while-guard
#     title: while with a bounds guard
#     drill_type: write
#     difficulty: medium
#     prompt: Write `skip_digits(s, i)` returning the index of the first non-digit of
#       `s` at or after `i` (or `len(s)`), with a `while` loop guarded by the length.
#     check: "skip_digits('12+345', 0) == 2 and skip_digits('12+345', 2) == 2
#       and skip_digits('12+345', 3) == 6 and skip_digits('', 0) == 0
#       and skip_digits('a1', 0) == 0"
#     notes: Test the bound first; and short-circuits, so s[i] is never read once
#       i == len(s).
#   - id: dict-delete-while-iterating
#     title: Deleting from a dict while looping over it
#     drill_type: fix
#     difficulty: hard
#     topics: [iteration, mutability]
#     prompt: |-
#       This should drop the keys whose count is 0, but it raises `RuntimeError`.
#       Fix it.
#       ```python
#       for k in counts:
#           if counts[k] == 0:
#               del counts[k]
#       ```
#     check: "counts == {'a': 2, 'c': 1}"
#     notes: A dict can't change size while you iterate over it; loop over a snapshot
#       with list(counts), or build a new dict.
# ---
import itertools
from itertools import pairwise

# @item countdown
for i in range(4, -1, -1):
    print(i)
# @alt
for i in reversed(range(5)):
    print(i)

# @item every-other-step
list(range(0, 10, 2))

# @item every-other-slice
list(range(10))[::2]

# @item backwards-with-index
# @setup
nums = [7, 8, 9]
# @answer
for i in range(len(nums) - 1, -1, -1):
    print(i, nums[i])

# @item inclusive-pairs
# @setup
n = 4
# @answer
pairs = []
for i in range(1, n + 1):
    for j in range(i + 1, n + 1):
        pairs.append((i, j))
# @alt
pairs = [(i, j) for i in range(1, n + 1) for j in range(i + 1, n + 1)]

# @item enumerate-pairs
# @setup
letters = ["x", "y"]
# @answer
for i, x in enumerate(letters):
    print(i, x)

# @item enumerate-start
# @setup
lines = ["alpha", "beta", "gamma"]
# @answer
for i, line in enumerate(lines, start=1):
    print(f"{i}: {line}")
# @alt
for i, line in enumerate(lines, 1):
    print(f"{i}: {line}")

# @item zip-pairs
# @setup
s = "abc"
nums = [1, 2, 3]
# @answer
list(zip(s, nums))

# @item zip-truncation
{"ann": 31, "bob": 25}

# @item adjacent-pairs-zip
# @setup
a = [1, 2, 3, 4]
# @answer
list(zip(a, a[1:]))

# @item pairwise-diffs
# @setup
a = [1, 4, 2, 6]
# @answer
diffs = [y - x for x, y in pairwise(a)]
# @alt
diffs = [y - x for x, y in itertools.pairwise(a)]

# @item break-continue
# @setup
nums = [4, -2, 5, -1, 3, 0, 7, 8]
# @answer
total = 0
for x in nums:
    if x < 0:
        continue
    if x == 0:
        break
    total += x
# @alt
total = 0
for x in nums:
    if x == 0:
        break
    if x < 0:
        continue
    total += x

# @item for-else
# @setup
nums = [2, 4, 9, 11, 15, 17]
# @answer
primes = []
for n in nums:
    for d in range(2, n):
        if n % d == 0:
            break
    else:
        primes.append(n)

# @item two-pointers-inward
# @setup
t = "racecar"
# @answer
l, r = 0, len(t) - 1
while l < r and t[l] == t[r]:
    l += 1
    r -= 1


# @item while-guard
def skip_digits(s: str, i: int) -> int:
    while i < len(s) and s[i].isdigit():
        i += 1
    return i


# @alt
def skip_digits(s, i):
    while i < len(s) and s[i].isdigit():
        i += 1
    return i


# @item dict-delete-while-iterating
# @setup
counts = {"a": 2, "b": 0, "c": 1, "d": 0}
# @answer
for k in list(counts):
    if counts[k] == 0:
        del counts[k]
# @alt
for k in list(counts.keys()):
    if counts[k] == 0:
        del counts[k]
# @alt
counts = {k: v for k, v in counts.items() if v != 0}

# @tests
