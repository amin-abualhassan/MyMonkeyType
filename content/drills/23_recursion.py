# ---
# id: drill.recursion
# title: Recursion and backtracking skeletons
# kind: drill
# topics: [recursion, backtracking, dp, combinatorics]
# patterns: [recursion, backtracking, memoization, dfs]
# structures: [list, hashmap]
# difficulty: medium
# notes: Base cases, the append / recurse / pop loop, subsets and permutations,
#   memo dict versus @cache, and returning versus accumulating results.
# items:
#   - id: factorial-base-case
#     title: Factorial with a base case
#     drill_type: write
#     difficulty: easy
#     prompt: Write `fact(n)` returning n! for any n >= 0, recursively.
#     check: fact(0) == 1 and fact(1) == 1 and fact(5) == 120 and fact(10) == 3628800
#     notes: The base case is the smallest input you can answer directly (0! is 1);
#       without one the calls never stop.
#     tags: [base-case]
#   - id: power-halving
#     title: Fast power by halving
#     drill_type: write
#     difficulty: medium
#     prompt: Write `power(x, n)` returning x to the power n (n >= 0) recursively,
#       halving n at each call so it takes O(log n) calls.
#     check: power(2, 0) == 1 and power(5, 1) == 5 and power(2, 10) == 1024 and
#       power(3, 5) == 243 and power(2, 61) == 2 ** 61
#     notes: Compute the half once and square it. Calling `power(x, n // 2)` twice
#       makes it O(n) again.
#     tags: [base-case]
#   - id: reverse-base-case
#     title: A base case the recursion actually reaches
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       `reverse("")` never returns (RecursionError). Fix the base case.
#       ```python
#       def reverse(s):
#           if len(s) == 1:
#               return s
#           return reverse(s[1:]) + s[0]
#       ```
#     check: reverse('') == '' and reverse('a') == 'a' and reverse('ab') == 'ba' and
#       reverse('abc') == 'cba'
#     notes: "`s[1:]` shrinks toward the empty string, so that is where the recursion
#       must stop; a length-1 base case is skipped for an empty input."
#     tags: [base-case]
#   - id: nested-sum
#     title: Recursing into nested lists
#     drill_type: write
#     difficulty: easy
#     prompt: Write `nested_sum(x)` adding up every int in `x`, where `x` is an int or
#       a list whose items are ints or such lists, recursively.
#     check: nested_sum([1, [2, [3, 4]], [], 5]) == 15 and nested_sum(7) == 7 and
#       nested_sum([]) == 0 and nested_sum([[[-2]], 1]) == -1
#     notes: The base case is the shape that needs no recursion (a plain int); every
#       list recurses into its items.
#     tags: [base-case]
#   - id: call-order
#     title: Before and after the recursive call
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       out = []
#
#       def walk(n):
#           if n == 0:
#               return
#           out.append(n)
#           walk(n - 1)
#           out.append(-n)
#
#       walk(2)
#       out
#       ```
#     expect: "[2, 1, -1, -2]"
#     notes: Code before the call runs on the way down, code after it on the way back
#       up in reverse order. That is where `path.pop()` undoes a choice.
#     tags: [call-stack]
#   - id: path-alias
#     title: Appending path without a copy
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       res, path = [], []
#       for x in [1, 2]:
#           path.append(x)
#           res.append(path)
#       res
#       ```
#     expect: "[[1, 2], [1, 2]]"
#     notes: "`res.append(path)` stores the same list object twice, so later changes
#       show in every entry. Store a copy with `path[:]`."
#     tags: [path-copy, gotcha]
#   - id: subsets-loop
#     title: Subsets, record at every call
#     drill_type: write
#     difficulty: medium
#     prompt: Collect every subset of `nums` into `res` with a backtracking
#       `dfs(start)` that records the current `path` on every call and extends it with
#       each later number (append, recurse, pop), then start it.
#     check: res == [[], [1], [1, 2], [1, 2, 3], [1, 3], [2], [2, 3], [3]] and path ==
#       []
#     notes: Every call is a subset, so record before the loop; `i + 1` keeps indices
#       increasing so no subset repeats. O(n * 2^n).
#     tags: [subsets, path-copy]
#   - id: subsets-take-skip
#     title: Subsets, take or skip each number
#     drill_type: write
#     difficulty: medium
#     prompt: Collect every subset of `nums` into `res` with a recursive `dfs(i)` that
#       first takes `nums[i]` (append, recurse, pop) and then skips it, recording
#       `path` when `i` reaches the end, then start it.
#     check: res == [[1, 2, 3], [1, 2], [1, 3], [1], [2, 3], [2], [3], []] and path ==
#       []
#     notes: Two branches per number (take it, skip it) give 2^n leaves, and only the
#       leaves are recorded.
#     tags: [subsets, path-copy]
#   - id: permutations-used
#     title: Permutations with a used list
#     drill_type: write
#     difficulty: hard
#     prompt: Collect every ordering of `nums` into `res` with a recursive `dfs()` that
#       tries each index not yet in `path`, marking it in `used` while it is there,
#       then start it.
#     check: res == [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2,
#       1]] and path == [] and used == [False, False, False]
#     notes: Undo in reverse order (pop, then clear `used[i]`) so the next branch
#       starts from the same state. O(n * n!).
#     tags: [permutations, path-copy]
#   - id: path-copy
#     title: Copy path into the results
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       This should fill `res` with `[0, 0]`, `[0, 1]`, `[1, 0]` and `[1, 1]`, but
#       it ends up with four empty lists. Fix it.
#       ```python
#       def dfs():
#           if len(path) == n:
#               res.append(path)
#               return
#           for b in (0, 1):
#               path.append(b)
#               dfs()
#               path.pop()
#
#       dfs()
#       ```
#     check: res == [[0, 0], [0, 1], [1, 0], [1, 1]] and path == []
#     notes: There is only one `path` list. Without a copy every entry of `res` is
#       that list, which is empty once the search is done.
#     tags: [path-copy, gotcha]
#   - id: fib-memo-dict
#     title: Memoise with a dict
#     drill_type: write
#     difficulty: medium
#     prompt: Write `fib(n)` (fib(0) is 0, fib(1) is 1) recursively, caching every
#       result in the dict `memo` so that `fib(80)` returns at once.
#     check: fib(0) == 0 and fib(1) == 1 and fib(10) == 55 and fib(80) ==
#       23416728348467685 and memo[10] == 55
#     notes: Look in the memo before recursing and store before returning, so each n
#       is computed once. O(n) instead of O(2^n).
#     tags: [memo]
#   - id: memo-to-cache
#     title: Memo dict to @cache
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite `climb` with `@cache` instead of the hand-made `memo` dict.
#       ```python
#       memo = {}
#
#       def climb(n):
#           if n <= 1:
#               return 1
#           if n not in memo:
#               memo[n] = climb(n - 1) + climb(n - 2)
#           return memo[n]
#       ```
#     check: climb(0) == 1 and climb(1) == 1 and climb(2) == 2 and climb(5) == 8 and
#       climb(70) == 308061521170129
#     notes: "`@cache` keys on the arguments, so it fits a pure function of hashable
#       arguments and replaces the memo bookkeeping."
#     tags: [memo]
#   - id: accumulate-to-return
#     title: Accumulating to returning results
#     drill_type: translate
#     difficulty: hard
#     prompt: |-
#       Rewrite `binary` so it returns its list directly, built from
#       `binary(n - 1)`, with no inner helper.
#       ```python
#       def binary(n):
#           res = []
#
#           def dfs(s):
#               if len(s) == n:
#                   res.append(s)
#                   return
#               dfs(s + "0")
#               dfs(s + "1")
#
#           dfs("")
#           return res
#       ```
#     check: binary(0) == [''] and binary(1) == ['0', '1'] and binary(2) == ['00',
#       '01', '10', '11'] and binary(3)[3] == '011' and len(binary(4)) == 16
#     notes: The base case is a list holding one empty string, not an empty list, or
#       nothing gets built. Each level extends every shorter answer.
#     tags: [returning]
#   - id: generate-parens
#     title: Balanced brackets by backtracking
#     drill_type: write
#     difficulty: hard
#     prompt: Write `parens(n)` returning every balanced string of n `(` and n `)`,
#       with an inner recursive `dfs(s, opened, closed)` that appends finished strings
#       to `res`, trying `(` before `)`.
#     check: parens(1) == ['()'] and parens(2) == ['(())', '()()'] and parens(3) ==
#       ['((()))', '(()())', '(())()', '()(())', '()()()'] and len(parens(4)) == 14
#     notes: A string grows by copy, so there is nothing to pop. Open while fewer than
#       n are open, close while closed < opened.
#     tags: [returning]
# ---
from functools import cache


# @item factorial-base-case
def fact(n):
    if n == 0:
        return 1
    return n * fact(n - 1)


# @alt
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)


# @item power-halving
def power(x, n):
    if n == 0:
        return 1
    half = power(x, n // 2)
    if n % 2 == 0:
        return half * half
    return half * half * x


# @alt
def power(x, n):
    if n == 0:
        return 1
    half = power(x, n // 2)
    return half * half if n % 2 == 0 else half * half * x


# @item reverse-base-case
def reverse(s):
    if not s:
        return s
    return reverse(s[1:]) + s[0]


# @alt
def reverse(s):
    if not s:
        return ""
    return reverse(s[1:]) + s[0]


# @alt
def reverse(s):
    if len(s) <= 1:
        return s
    return reverse(s[1:]) + s[0]


# @item nested-sum
def nested_sum(x):
    if isinstance(x, int):
        return x
    return sum(nested_sum(y) for y in x)


# @alt
def nested_sum(x):
    if isinstance(x, int):
        return x
    total = 0
    for y in x:
        total += nested_sum(y)
    return total


# @item call-order
[2, 1, -1, -2]

# @item path-alias
[[1, 2], [1, 2]]

# @item subsets-loop
# @setup
nums = [1, 2, 3]
res, path = [], []


# @answer
def dfs(start):
    res.append(path[:])
    for i in range(start, len(nums)):
        path.append(nums[i])
        dfs(i + 1)
        path.pop()


dfs(0)


# @item subsets-take-skip
# @setup
nums = [1, 2, 3]
res, path = [], []


# @answer
def dfs(i):
    if i == len(nums):
        res.append(path[:])
        return
    path.append(nums[i])
    dfs(i + 1)
    path.pop()
    dfs(i + 1)


dfs(0)


# @item permutations-used
# @setup
nums = [1, 2, 3]
res, path = [], []
used = [False] * len(nums)


# @answer
def dfs():
    if len(path) == len(nums):
        res.append(path[:])
        return
    for i in range(len(nums)):
        if used[i]:
            continue
        used[i] = True
        path.append(nums[i])
        dfs()
        path.pop()
        used[i] = False


dfs()


# @alt
def dfs():
    if len(path) == len(nums):
        res.append(path[:])
        return
    for i in range(len(nums)):
        if not used[i]:
            used[i] = True
            path.append(nums[i])
            dfs()
            path.pop()
            used[i] = False


dfs()


# @item path-copy
# @setup
n = 2
res, path = [], []


# @answer
def dfs():
    if len(path) == n:
        res.append(path[:])
        return
    for b in (0, 1):
        path.append(b)
        dfs()
        path.pop()


dfs()


# @alt
def dfs():
    if len(path) == n:
        res.append(path.copy())
        return
    for b in (0, 1):
        path.append(b)
        dfs()
        path.pop()


dfs()


# @alt
def dfs():
    if len(path) == n:
        res.append(list(path))
        return
    for b in (0, 1):
        path.append(b)
        dfs()
        path.pop()


dfs()


# @item fib-memo-dict
# @setup
memo = {}


# @answer
def fib(n):
    if n < 2:
        return n
    if n in memo:
        return memo[n]
    memo[n] = fib(n - 1) + fib(n - 2)
    return memo[n]


# @alt
def fib(n):
    if n in memo:
        return memo[n]
    if n < 2:
        return n
    memo[n] = fib(n - 1) + fib(n - 2)
    return memo[n]


# @item memo-to-cache
@cache
def climb(n):
    if n <= 1:
        return 1
    return climb(n - 1) + climb(n - 2)


# @item accumulate-to-return
def binary(n):
    if n == 0:
        return [""]
    return [s + b for s in binary(n - 1) for b in "01"]


# @alt
def binary(n):
    if n == 0:
        return [""]
    res = []
    for s in binary(n - 1):
        res.append(s + "0")
        res.append(s + "1")
    return res


# @item generate-parens
def parens(n):
    res = []

    def dfs(s, opened, closed):
        if len(s) == 2 * n:
            res.append(s)
            return
        if opened < n:
            dfs(s + "(", opened + 1, closed)
        if closed < opened:
            dfs(s + ")", opened, closed + 1)

    dfs("", 0, 0)
    return res


# @tests
