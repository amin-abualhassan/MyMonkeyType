# ---
# id: drill.dp
# title: DP skeletons
# kind: drill
# topics: [dp]
# patterns: [dp-1d, dp-2d, knapsack, memoization]
# difficulty: medium
# notes: The shapes every DP answer starts from. Table size, base case, loop order and
#   the cell that holds the answer.
# items:
#   - id: table-1d
#     title: 1-D table of zeros
#     drill_type: write
#     difficulty: easy
#     prompt: Make `dp` a list of `n + 1` zeros, one slot for each prefix length from 0
#       to n.
#     check: "dp == [0, 0, 0, 0, 0, 0]"
#     notes: The extra slot is the empty prefix, so dp[i] can mean "the first i items".
#   - id: table-2d
#     title: 2-D table with separate rows
#     drill_type: write
#     difficulty: easy
#     prompt: Make `dp` an (m + 1) x (n + 1) table of zeros whose rows are separate
#       lists.
#     check: "len(dp) == m + 1 and all(row == [0] * (n + 1) for row in dp) and
#       len({id(row) for row in dp}) == m + 1"
#     notes: "Build each row inside the comprehension; `[[0] * (n + 1)] * (m + 1)` repeats
#       one row object."
#   - id: inf-init
#     title: Infinity table with a zero base case
#     drill_type: write
#     difficulty: easy
#     prompt: Make `dp` a list of `amount + 1` infinities, then set the base case `dp[0]`
#       to 0.
#     check: 'dp[0] == 0 and len(dp) == amount + 1 and all(x == float("inf") for x in
#       dp[1:])'
#     notes: Infinity means "not reachable yet", so min() can only improve it; making 0
#       costs nothing.
#   - id: climb-stairs-table
#     title: Bottom-up 1-D fill
#     drill_type: write
#     difficulty: easy
#     prompt: Write `climb_stairs(n)`, the number of ways up n steps taking 1 or 2 at a
#       time, bottom-up with a `dp` list of `n + 1` ones, ending with `return dp[-1]`.
#     check: "[climb_stairs(n) for n in range(1, 8)] == [1, 2, 3, 5, 8, 13, 21]"
#     notes: dp[0] and dp[1] are both 1; each later step adds the two before it. O(n)
#       time and space.
#   - id: rob-rolling
#     title: Two rolling variables
#     drill_type: write
#     difficulty: medium
#     prompt: Write `rob(nums)`, the largest sum of values with no two adjacent, in O(1)
#       extra space with two rolling variables `prev, cur`.
#     check: "rob([2, 7, 9, 3, 1]) == 12 and rob([2, 1, 1, 2]) == 4 and rob([5]) == 5
#       and rob([]) == 0 and rob([1, 3, 1]) == 3"
#     notes: cur is the best so far and prev the best one step back; the tuple
#       assignment updates both from the old values.
#   - id: fib-rolling
#     title: Table to rolling variables
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite with two rolling variables `a, b` instead of the list (O(1) space).
#       ```python
#       def fib(n: int) -> int:
#           dp = [0] * (n + 2)
#           dp[1] = 1
#           for i in range(2, n + 1):
#               dp[i] = dp[i - 1] + dp[i - 2]
#           return dp[n]
#       ```
#     check: "[fib(n) for n in range(10)] == [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]"
#     notes: Each step reads only the last two values, so two names replace the table;
#       the tuple assignment reads the old a before it changes.
#   - id: grid-paths-table
#     title: Bottom-up 2-D fill
#     drill_type: write
#     difficulty: medium
#     prompt: Write `unique_paths(m, n)`, the number of right/down paths across an m x n
#       grid, filling a 2-D `dp` of ones from cell (1, 1) and returning the bottom-right
#       cell.
#     check: "unique_paths(3, 7) == 28 and unique_paths(3, 2) == 3 and unique_paths(1, 5)
#       == 1 and unique_paths(4, 4) == 20 and unique_paths(2, 3) == 3"
#     notes: Row 0 and column 0 have one path each; every other cell adds the cell above
#       and the cell to its left. O(mn).
#   - id: coin-change
#     title: Fewest coins with an infinity table
#     drill_type: write
#     difficulty: medium
#     prompt: Write `coin_change(coins, amount)`, the fewest coins that sum to `amount`
#       (or -1 if none do), with an infinity-filled `dp` whose `dp[0]` is 0.
#     check: "coin_change([1, 2, 5], 11) == 3 and coin_change([2], 3) == -1 and
#       coin_change([7], 0) == 0 and coin_change([1], 1) == 1 and coin_change([2, 5], 6)
#       == 3 and coin_change([3, 4], 8) == 2"
#     notes: Unreachable amounts stay infinite, so the last line turns infinity into -1.
#       O(amount * len(coins)).
#   - id: knapsack-reverse
#     title: 0/1 knapsack loops capacities downward
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       Each item may be taken at most once, but this lets the same item count again.
#       Fix it.
#       ```python
#       def knapsack(weights: list[int], values: list[int], cap: int) -> int:
#           dp = [0] * (cap + 1)
#           for w, v in zip(weights, values):
#               for c in range(w, cap + 1):
#                   dp[c] = max(dp[c], dp[c - w] + v)
#           return dp[-1]
#       ```
#     check: "knapsack([1, 3, 4], [15, 20, 30], 4) == 35 and knapsack([2], [5], 4) == 5
#       and knapsack([2, 2], [3, 4], 4) == 7 and knapsack([5], [10], 4) == 0"
#     notes: Going downward, dp[c - w] still holds the value from before this item, so
#       each item is counted once. Upward is unbounded knapsack.
#   - id: forward-reuse
#     title: What an upward capacity loop does
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       One item weighs 2 and is worth 3. What is `dp` after this loop?
#       ```python
#       dp = [0] * 5
#       for c in range(2, 5):
#           dp[c] = max(dp[c], dp[c - 2] + 3)
#       dp
#       ```
#     expect: "[0, 0, 3, 3, 6]"
#     notes: dp[4] reads dp[2], which this same item already filled, so the item is used
#       twice.
#   - id: cache-calls
#     title: How often a cached function runs
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does the last line evaluate to? (`calls` counts runs of the body.)
#       ```python
#       calls = 0
#       @cache
#       def f(n):
#           global calls
#           calls += 1
#           return n if n < 2 else f(n - 1) + f(n - 2)
#       (f(10), calls)
#       ```
#     expect: "(55, 11)"
#     notes: With the cache the body runs once per distinct argument, 0 to 10; without it
#       f(10) runs it 177 times.
#   - id: lcs-memo
#     title: Memoised dfs over two indices
#     drill_type: write
#     difficulty: hard
#     prompt: Write a memoised `dfs(i, j)` with `@cache`, the length of the longest
#       common subsequence of `a[i:]` and `b[j:]`.
#     check: "dfs(0, 0) == 4 and dfs(3, 2) == 2 and dfs(4, 0) == 3 and dfs(4, 4) == 1
#       and dfs(5, 1) == 2 and dfs(6, 5) == 0 and dfs(7, 0) == 0 and dfs(0, 6) == 0 and
#       dfs.cache_info().currsize > 0"
#     notes: A state is a pair of suffixes; on a match take both characters, else skip
#       one side. O(len(a) * len(b)) states.
#   - id: min-cost-memo
#     title: Memoised dfs over one index
#     drill_type: write
#     difficulty: medium
#     prompt: Write a memoised `dfs(i)` with `@cache`, the cheapest way past the end of
#       `cost` from step i, paying `cost[i]` and then moving 1 or 2 steps.
#     check: "dfs(0) == 25 and dfs(1) == 15 and dfs(2) == 20 and dfs(3) == 0 and dfs(4)
#       == 0 and dfs.cache_info().currsize > 0"
#     notes: Past the end costs 0; the answer to the full problem is min(dfs(0), dfs(1)).
#       O(n) states.
#   - id: lis
#     title: Longest increasing subsequence, O(n^2)
#     drill_type: write
#     difficulty: medium
#     prompt: Write `lis(nums)`, the length of the longest strictly increasing
#       subsequence, in O(n^2) with `dp[i]` as the best length ending at index i.
#     check: "lis([10, 9, 2, 5, 3, 7, 101, 18]) == 4 and lis([7, 7, 7]) == 1 and lis([1,
#       2, 3, 4]) == 4 and lis([]) == 0 and lis([4, 3, 2]) == 1"
#     notes: Every index starts at 1 (itself) and extends any smaller value before it;
#       max(dp, default=0) covers the empty list.
# ---
from functools import cache

# @item table-1d
# @setup
n = 5
# @answer
dp = [0] * (n + 1)

# @item table-2d
# @setup
m, n = 2, 3
# @answer
dp = [[0] * (n + 1) for _ in range(m + 1)]

# @item inf-init
# @setup
amount = 4
# @answer
dp = [float("inf")] * (amount + 1)
dp[0] = 0


# @item climb-stairs-table
def climb_stairs(n: int) -> int:
    dp = [1] * (n + 1)
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[-1]


# @item rob-rolling
def rob(nums: list[int]) -> int:
    prev, cur = 0, 0
    for x in nums:
        prev, cur = cur, max(cur, prev + x)
    return cur


# @item fib-rolling
def fib(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


# @item grid-paths-table
def unique_paths(m: int, n: int) -> int:
    dp = [[1] * n for _ in range(m)]
    for r in range(1, m):
        for c in range(1, n):
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
    return dp[-1][-1]


# @item coin-change
def coin_change(coins: list[int], amount: int) -> int:
    dp = [float("inf")] * (amount + 1)
    dp[0] = 0
    for i in range(1, amount + 1):
        for c in coins:
            if c <= i:
                dp[i] = min(dp[i], dp[i - c] + 1)
    return dp[-1] if dp[-1] != float("inf") else -1


# @item knapsack-reverse
def knapsack(weights: list[int], values: list[int], cap: int) -> int:
    dp = [0] * (cap + 1)
    for w, v in zip(weights, values):
        for c in range(cap, w - 1, -1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[-1]


# @item forward-reuse
[0, 0, 3, 3, 6]

# @item cache-calls
(55, 11)

# @item lcs-memo
# @setup
a, b = "abcbdab", "bdcaba"


# @answer
@cache
def dfs(i: int, j: int) -> int:
    if i == len(a) or j == len(b):
        return 0
    if a[i] == b[j]:
        return 1 + dfs(i + 1, j + 1)
    return max(dfs(i + 1, j), dfs(i, j + 1))


# @item min-cost-memo
# @setup
cost = [10, 15, 20]


# @answer
@cache
def dfs(i: int) -> int:
    if i >= len(cost):
        return 0
    return cost[i] + min(dfs(i + 1), dfs(i + 2))


# @item lis
def lis(nums: list[int]) -> int:
    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp, default=0)


# @tests
