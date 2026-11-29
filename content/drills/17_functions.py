# ---
# id: drill.functions
# title: Functions and scope
# kind: drill
# topics: [scope, functional, recursion, typing]
# patterns: [memoization]
# difficulty: medium
# notes: Defaults, *args and **kwargs, lambdas, closures, nonlocal and global, a
#   memoised nested dfs and the recursion limit.
# items:
#   - id: default-arg
#     title: Default argument value
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Write `greet(name, greeting)` where `greeting` defaults to `"Hello"`; it
#       returns an f-string like `Hello, Ann!`.
#     check: "greet('Ann') == 'Hello, Ann!' and greet('Bo', 'Hi') == 'Hi, Bo!' and
#       greet('Cy', greeting='Yo') == 'Yo, Cy!'"
#     notes: Parameters with defaults come after the ones without; callers may pass
#       them by position or by name.
#   - id: mutable-default-shared
#     title: A mutable default is shared between calls
#     drill_type: predict
#     difficulty: medium
#     tags: [gotcha]
#     prompt: |-
#       What does the last line evaluate to?
#       ```python
#       def add(x, acc=[]):
#           acc.append(x)
#           return acc
#       add(1)
#       add(2)
#       ```
#     expect: "[1, 2]"
#     notes: The default list is built once, when `def` runs, and every call that
#       omits `acc` appends to that same list.
#   - id: args-kwargs
#     title: Accept any positional and keyword arguments
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Write `collect` that accepts any positional arguments (`args`) and any
#       keyword arguments (`kwargs`) and returns them as the pair `(args, kwargs)`.
#     check: "collect(1, 2, k=3) == ((1, 2), {'k': 3}) and collect() == ((), {}) and
#       collect(x=1) == ((), {'x': 1})"
#     notes: "`*args` arrives as a tuple and `**kwargs` as a dict; the names are only
#       a convention, the stars do the work."
#   - id: unpack-call
#     title: Unpack a list and a dict into a call
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Call `point` twice: once with its arguments unpacked from the list `args`
#       (store the result in `a`), once from the dict `opts` (store it in `b`).
#     check: "a == 12 and b == 43"
#     notes: "`*` spreads a sequence into positional arguments, `**` spreads a dict
#       into keyword arguments matched by name."
#   - id: return-several
#     title: Return several values at once
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Write `min_max(nums)` that returns the smallest and the largest value
#       together, in one `return`.
#     check: "min_max([4, 1, 7]) == (1, 7) and min_max([5]) == (5, 5) and
#       min_max([-2, -9]) == (-9, -2)"
#     notes: "`return a, b` returns one tuple; the caller unpacks it with
#       `lo, hi = min_max(nums)`."
#   - id: unpack-divmod
#     title: Unpack a returned pair in one line
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite with tuple unpacking, in one line.
#       ```python
#       res = divmod(17, 5)
#       q = res[0]
#       r = res[1]
#       ```
#     check: "q == 3 and r == 2"
#     notes: "`divmod(a, b)` returns `(a // b, a % b)`; unpacking names both parts
#       at once."
#   - id: lambda-reduce
#     title: Lambda passed to reduce
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Multiply all of `nums` together into `prod` with `reduce` (already
#       imported from functools) and a `lambda`.
#     check: "prod == 24 and nums == [2, 3, 4]"
#     notes: A lambda is one expression with no `return`; `reduce` folds the list
#       left to right through it.
#   - id: lambda-to-def
#     title: Lambda to def
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite this lambda as a regular `def` function.
#       ```python
#       area = lambda w, h: w * h
#       ```
#     check: "area(3, 4) == 12 and area(5, 1) == 5"
#     notes: Assigning a lambda to a name is what `def` is for; `def` also gives the
#       function a real name in tracebacks.
#   - id: late-binding-fix
#     title: Lambdas in a loop all see the last value
#     drill_type: fix
#     difficulty: hard
#     tags: [gotcha]
#     prompt: |-
#       Each function should return its own `i` (0, 1, 2), but all of them
#       return 2. Fix it with a default argument.
#       ```python
#       fs = [lambda: i for i in range(3)]
#       ```
#     check: "[f() for f in fs] == [0, 1, 2]"
#     notes: A closure looks `i` up when it is called, after the loop ends; `i=i`
#       evaluates it once per lambda, when the lambda is made.
#   - id: closure-multiplier
#     title: Closure over an argument
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `make_multiplier(k)` that returns an inner function `mul(x)`
#       multiplying `x` by `k`.
#     check: "make_multiplier(3)(5) == 15 and make_multiplier(0)(9) == 0 and
#       make_multiplier(-2)(4) == -8"
#     notes: The inner function keeps `k` alive after `make_multiplier` returns;
#       reading an outer name needs no keyword.
#   - id: nonlocal-counter
#     title: Counter with nonlocal
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       Write `make_counter()` that returns an inner function `inc()`: it adds 1
#       to a `count` kept in the enclosing function and returns the new count.
#     check: "(c := make_counter()) and [c(), c(), c()] == [1, 2, 3] and
#       make_counter()() == 1"
#     notes: "`count += 1` assigns, so without `nonlocal count` Python treats
#       `count` as local to `inc` and raises UnboundLocalError."
#   - id: global-fix
#     title: Assign to a module-level name
#     drill_type: fix
#     difficulty: medium
#     tags: [gotcha]
#     prompt: |-
#       `add` should add `x` to the module-level `total` and return it, but it
#       raises `UnboundLocalError`. Fix it.
#       ```python
#       def add(x):
#           total += x
#           return total
#       ```
#     check: "add(5) == 5 and add(2) == 7 and total == 7"
#     notes: "`global` is for module-level names, `nonlocal` for an enclosing
#       function's; without either, assigning makes the name local."
#   - id: scope-predict
#     title: nonlocal changes the enclosing function only
#     drill_type: predict
#     difficulty: hard
#     tags: [gotcha]
#     prompt: |-
#       What does the last line evaluate to?
#       ```python
#       x = "global"
#       def outer():
#           x = "outer"
#           def inner():
#               nonlocal x
#               x = "inner"
#           inner()
#           return x
#       outer(), x
#       ```
#     expect: "('inner', 'global')"
#     notes: "`nonlocal x` binds the nearest enclosing function's `x`; the module's
#       `x` would need `global x`."
#   - id: type-hints
#     title: LeetCode-style type hints
#     drill_type: write
#     difficulty: medium
#     prompt: |-
#       LeetCode style, write `class Solution` with a method `lastOrNone` whose
#       `nums` is a `List[int]` and which returns the last item, or `None` when
#       `nums` is empty (an `Optional[int]`). `List` and `Optional` are imported.
#     check: "Solution().lastOrNone([3, 5, 8]) == 8 and Solution().lastOrNone([]) is
#       None and get_type_hints(Solution.lastOrNone) == {'nums': List[int],
#       'return': Optional[int]}"
#     notes: "A hint follows each parameter after a colon and the return type
#       follows `->`; Python does not enforce them."
#   - id: cache-dfs
#     title: Memoised nested dfs with @cache
#     drill_type: write
#     difficulty: hard
#     prompt: |-
#       Write `count_paths(rows, cols)`: the number of ways from the top-left to
#       the bottom-right cell moving only right or down, with a nested `dfs(r, c)`
#       memoised by `@cache` (a cell in the last row or column has one path).
#     check: "count_paths(3, 3) == 6 and count_paths(3, 7) == 28 and
#       count_paths(1, 5) == 1 and count_paths(18, 18) == 2333606220"
#     notes: "`@cache` sits on the inner `def`, so each call of `count_paths` gets a
#       fresh cache; O(rows * cols) states instead of exponential."
#   - id: recursion-limit
#     title: Raise the recursion limit
#     drill_type: write
#     difficulty: easy
#     prompt: |-
#       Raise Python's recursion limit to one million (`10**6`), as before a
#       recursive DFS that can go 10^5 calls deep. `sys` is imported.
#     check: "[sys.getrecursionlimit() == 10**6, sys.setrecursionlimit(1000)][0]"
#     notes: CPython's default limit is 1000, too low for a DFS down a 10^5-node
#       path; an iterative stack avoids the problem.
# ---
import sys
from functools import cache, reduce
from typing import List, Optional, get_type_hints


# @item default-arg
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"


# @item mutable-default-shared
[1, 2]


# @item args-kwargs
def collect(*args, **kwargs):
    return args, kwargs


# @item unpack-call
# @setup
def point(x, y):
    return x * 10 + y


args = [1, 2]
opts = {"y": 3, "x": 4}
# @answer
a = point(*args)
b = point(**opts)


# @item return-several
def min_max(nums):
    return min(nums), max(nums)


# @item unpack-divmod
q, r = divmod(17, 5)

# @item lambda-reduce
# @setup
nums = [2, 3, 4]
# @answer
prod = reduce(lambda a, b: a * b, nums)


# @item lambda-to-def
def area(w, h):
    return w * h


# @item late-binding-fix
fs = [lambda i=i: i for i in range(3)]


# @item closure-multiplier
def make_multiplier(k):
    def mul(x):
        return x * k

    return mul


# @item nonlocal-counter
def make_counter():
    count = 0

    def inc():
        nonlocal count
        count += 1
        return count

    return inc


# @item global-fix
# @setup
total = 0


# @answer
def add(x):
    global total
    total += x
    return total


# @item scope-predict
("inner", "global")


# @item type-hints
class Solution:
    def lastOrNone(self, nums: List[int]) -> Optional[int]:
        return nums[-1] if nums else None


# @item cache-dfs
def count_paths(rows, cols):
    @cache
    def dfs(r, c):
        if r == rows - 1 or c == cols - 1:
            return 1
        return dfs(r + 1, c) + dfs(r, c + 1)

    return dfs(0, 0)


# @item recursion-limit
sys.setrecursionlimit(10**6)
# @alt
sys.setrecursionlimit(1000000)
# @alt
sys.setrecursionlimit(1_000_000)

# @tests
