# ---
# id: drill.conditions
# title: Conditions, truthiness and None
# kind: drill
# topics: [truthiness, control-flow]
# difficulty: medium
# drill_type: write
# notes: Conditional expressions, guards that short-circuit, what counts as false,
#   and checking for None the right way.
# items:
#   - id: running-min
#     title: Running minimum from infinity
#     difficulty: easy
#     tags: [seed]
#     prompt: Compute the minimum of `nums` into `m` with a loop that starts from
#       infinity (no `min(nums)`).
#     check: "m == 3"
#     notes: Infinity loses every comparison, so the first item always replaces it;
#       for a running maximum start from `-float("inf")`.
#   - id: parity
#     title: Even or odd in one line
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Write `parity(n)` that returns `'even'` or `'odd'` in one line;
#       `parity(7)` is `'odd'`.
#     check: "parity(7) == 'odd' and parity(10) == 'even' and parity(0) == 'even'
#       and parity(-3) == 'odd'"
#     notes: "`a if cond else b` is an expression, so it fits in a return or an
#       assignment; `n % 2` is 0 or 1 even for a negative n."
#   - id: peek
#     title: Top of a stack or -1
#     difficulty: easy
#     tags: [seed]
#     prompt: |-
#       Write `peek(stack)` that returns the top of `stack`, or `-1` if it's empty,
#       in one line, without changing `stack`.
#     check: "peek([]) == -1 and peek([8]) == 8 and peek(s := [1, 3, 5]) == 5
#       and s == [1, 3, 5]"
#     notes: Test the list's truthiness before indexing; `stack[-1]` on an empty list
#       raises IndexError.
#   - id: pop-while
#     title: Pop while the top is too big, safely
#     tags: [seed]
#     prompt: |-
#       Write `trim(stack)`: pop while the top is greater than 2, safely (the stack
#       may run empty), then return it. `trim([1, 3, 5])` gives `[1]`.
#     check: "trim([1, 3, 5]) == [1] and trim([4, 6]) == [] and trim([2, 7]) == [2]
#       and trim([]) == []"
#     notes: "Guard first: `and` stops at an empty `stack` before `stack[-1]` can raise.
#       The monotonic-stack pop loop has exactly this shape."
#   - id: is-none
#     title: Check for None the right way
#     difficulty: easy
#     tags: [seed]
#     prompt: Check whether `node` is `None`, the right way; its class makes `==`
#       always true and `bool(node)` false.
#     expect: "False"
#     notes: "`is` compares identity and can't be overridden; `== None` calls `__eq__`
#       and `not node` calls `__bool__`, both up to the class (and `not` also fires
#       for 0 or an empty list)."
#   - id: falsy-values
#     title: Which values are falsy
#     difficulty: easy
#     tags: [seed]
#     prompt: Which values in `vals` are falsy? Keep them, in order, as a list.
#     expect: "[0, [], None]"
#     notes: Falsy are None, False, zero of any number type and empty containers and
#       strings; `'0'`, `' '` and `[0]` are not empty, so they are truthy.
#   - id: chained-bounds
#     title: Grid bounds with chained comparisons
#     prompt: Keep the cells `(r, c)` of `cells` that lie inside a `rows` x `cols`
#       grid, using chained comparisons.
#     expect: "[(0, 0), (2, 3)]"
#     notes: "`0 <= r < rows` means `0 <= r and r < rows` with `r` evaluated once; the
#       house bounds check for grid neighbours."
#   - id: or-default
#     title: A default with or
#     difficulty: easy
#     prompt: Replace each empty or missing name in `names` with `'anonymous'`, using
#       `or`.
#     expect: "['ann', 'anonymous', 'anonymous', 'bo']"
#     notes: "`a or b` gives `a` if it is truthy, else `b` (a value, not a bool); right
#       here because every falsy name should be replaced."
#   - id: or-zero-trap
#     title: The `or` default that eats zero
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `pick` should fall back to `default` only when `x` is `None`, but
#       `pick(0, 5)` returns 5. Fix it.
#       ```python
#       def pick(x, default):
#           return x or default
#       ```
#     check: "pick(0, 5) == 0 and pick(None, 5) == 5 and pick('', 'z') == ''
#       and pick([], [1]) == [] and pick(3, 5) == 3"
#     notes: "`x or default` replaces every falsy value, so 0, '' and [] are lost; test
#       `is None` when only a missing value should fall back."
#   - id: walrus-while
#     title: Walrus in a while loop
#     prompt: Read `f` with `f.readline()` and `:=` in the `while` condition,
#       collecting each line without its newline in `lines`.
#     check: "lines == ['ab', ' cd ']"
#     notes: "`readline` returns '' at the end, which is falsy and ends the loop; `:=`
#       assigns and tests in one place (Python 3.8+)."
#   - id: in-operator
#     title: What `in` checks
#     drill_type: predict
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       d = {"a": 1, "b": 2}
#       (1 in d, "ell" in "hello", 10 in range(10), 9 in range(0, 10, 3))
#       ```
#     expect: "(False, True, False, True)"
#     notes: "`in` checks a dict's keys (use `d.values()` for values), a string's
#       substrings, and a range by O(1) arithmetic with the stop excluded."
#   - id: compare-sequences
#     title: Comparing lists and tuples
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       ([1, 2, 3] < [1, 3], [1, 2] < [1, 2, 0], (2, "b") < (2, "a"), (1, 2) == [1, 2])
#       ```
#     expect: "(True, True, False, False)"
#     notes: Sequences compare item by item and the first difference decides; a prefix
#       is smaller. A tuple never equals a list, and `<` between them raises TypeError.
#   - id: sort-versions
#     title: Sort versions as tuples of ints
#     prompt: |-
#       Sort `versions` by their numeric parts, comparing them as tuples of ints, so
#       `'1.9'` < `'1.9.3'` < `'1.10.0'`.
#     expect: "['1.9', '1.9.3', '1.10.0', '2.0']"
#     notes: As strings `'1.10.0'` sorts before `'1.9'` because `'1' < '9'`; as tuples
#       `(1, 9) < (1, 9, 3) < (1, 10, 0)`, since a prefix comes first.
#   - id: guard-order
#     title: Bounds check before the index
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       `scan` should return the index of the first `target`, or `len(nums)` if it
#       isn't there, but it raises IndexError when `target` is missing. Fix it.
#       ```python
#       def scan(nums, target):
#           i = 0
#           while nums[i] != target and i < len(nums):
#               i += 1
#           return i
#       ```
#     check: "scan([4, 8, 15], 16) == 3 and scan([4, 8, 15], 8) == 1
#       and scan([4], 4) == 0 and scan([], 1) == 0"
#     notes: "`and` runs left to right and stops at the first false, so the bounds check
#       goes first and protects the index."
#   - id: truthy-empty
#     title: Empty check by truthiness
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite `status` with a single return line: a conditional expression that
#       tests `stack` for truthiness (no `len`).
#       ```python
#       def status(stack):
#           if len(stack) == 0:
#               return "empty"
#           return "busy"
#       ```
#     check: "status([]) == 'empty' and status([0]) == 'busy' and status([1, 2]) == 'busy'"
#     notes: An empty container is falsy and any non-empty one truthy, even `[0]`;
#       `if not stack` is the idiomatic empty check.
# ---
import io


class Node:
    def __eq__(self, other):
        return True

    def __bool__(self):
        return False


# @item running-min
# @setup
nums = [5, 3, 8]
# @answer
m = float("inf")
for x in nums:
    m = min(m, x)
# @alt
m = float("inf")
for x in nums:
    if x < m:
        m = x


# @item parity
def parity(n):
    return "even" if n % 2 == 0 else "odd"


# @alt
def parity(n):
    return "odd" if n % 2 else "even"


# @item peek
def peek(stack):
    return stack[-1] if stack else -1


# @item pop-while
def trim(stack):
    while stack and stack[-1] > 2:
        stack.pop()
    return stack


# @item is-none
# @setup
node = Node()
# @answer
node is None

# @item falsy-values
# @setup
vals = [0, "0", [], [0], None, " "]
# @answer
[v for v in vals if not v]

# @item chained-bounds
# @setup
rows, cols = 3, 4
cells = [(0, 0), (2, 3), (3, 1), (-1, 2), (1, 4)]
# @answer
[(r, c) for r, c in cells if 0 <= r < rows and 0 <= c < cols]

# @item or-default
# @setup
names = ["ann", "", None, "bo"]
# @answer
[name or "anonymous" for name in names]


# @item or-zero-trap
def pick(x, default):
    return default if x is None else x


# @alt
def pick(x, default):
    return x if x is not None else default


# @item walrus-while
# @setup
f = io.StringIO("ab\n cd \n")
# @answer
lines = []
while line := f.readline():
    lines.append(line.rstrip("\n"))
# @alt
lines = []
while line := f.readline():
    lines.append(line.removesuffix("\n"))

# @item in-operator
(False, True, False, True)

# @item compare-sequences
(True, True, False, False)

# @item sort-versions
# @setup
versions = ["1.10.0", "1.9.3", "2.0", "1.9"]
# @answer
sorted(versions, key=lambda v: tuple(map(int, v.split("."))))
# @alt
sorted(versions, key=lambda v: tuple(int(x) for x in v.split(".")))


# @item guard-order
def scan(nums, target):
    i = 0
    while i < len(nums) and nums[i] != target:
        i += 1
    return i


# @item truthy-empty
def status(stack):
    return "busy" if stack else "empty"


# @alt
def status(stack):
    return "empty" if not stack else "busy"


# @tests
