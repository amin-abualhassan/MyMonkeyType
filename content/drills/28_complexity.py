# ---
# id: drill.complexity
# title: Complexity-aware idioms
# kind: drill
# topics: [complexity]
# patterns: [hashing, prefix-sum, sliding-window, two-pointers, binary-search, top-k]
# structures: [set, deque, heap]
# difficulty: medium
# notes: The same answer in a better big-O. Sets for lookups, deques for queues, join
#   for strings, prefix sums for ranges, one sort, no needless slices.
# items:
#   - id: has-dup-set
#     title: Membership tests on a set
#     drill_type: write
#     difficulty: easy
#     prompt: Write `has_dup(nums)` in O(n), one pass with a set `seen` that returns True
#       as soon as a value repeats.
#     check: "has_dup([1, 2, 3, 1]) and has_dup([4, 4]) and not has_dup([1, 2, 3]) and
#       not has_dup([])"
#     notes: x in set is O(1) on average; the same test on a list scans it, which makes
#       the loop O(n^2).
#   - id: list-to-set-lookup
#     title: List lookups to set lookups
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Rewrite so each membership test is O(1), building a set `allowed` from `b` once
#       and keeping the comprehension.
#       ```python
#       res = [x for x in a if x in b]
#       ```
#     check: "res == [1, 1, 9]"
#     notes: The set costs O(len(b)) once; then each lookup is O(1) instead of a scan of
#       b. The order and repeats of a are kept.
#   - id: dict-in-keys
#     title: What in checks on a dict
#     drill_type: predict
#     difficulty: easy
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       d = {"a": 1, "b": 2}
#       (1 in d, "a" in d, 2 in d.values())
#       ```
#     expect: "(False, True, True)"
#     notes: in on a dict looks at the keys, in O(1); in d.values() is a linear scan.
#   - id: deque-popleft
#     title: O(1) pops from the front
#     drill_type: write
#     difficulty: easy
#     prompt: Make `q` a deque of `nums`, then take its front value into `first` in O(1).
#     check: "first == 3 and list(q) == [1, 2] and nums == [3, 1, 2]"
#     notes: popleft() is O(1); list.pop(0) shifts every remaining item left, O(n) per
#       call.
#   - id: bfs-popleft
#     title: A queue that pops the wrong end
#     drill_type: fix
#     difficulty: medium
#     prompt: |-
#       This should visit the nodes level by level (1, 2, 3, 4, 5) but goes deep first.
#       Fix it.
#       ```python
#       q = deque([1])
#       order = []
#       while q:
#           node = q.pop()
#           order.append(node)
#           q.extend(adj[node])
#       ```
#     check: "order == [1, 2, 3, 4, 5]"
#     notes: A queue takes from the front; pop() takes from the back and turns BFS into
#       DFS. Both ends are O(1) on a deque.
#   - id: join-not-concat
#     title: String += in a loop to join
#     drill_type: translate
#     difficulty: easy
#     prompt: |-
#       Rewrite as one `join` call, O(n) overall.
#       ```python
#       s = ""
#       for w in words:
#           s += w.upper()
#       ```
#     check: "s == 'ABCDE'"
#     notes: Strings are immutable, so each += may copy everything built so far, O(n^2)
#       over the loop; join sizes the result once.
#   - id: stars-stack-join
#     title: Build with a list, join once
#     drill_type: write
#     difficulty: medium
#     prompt: Build `res` from `s`, where each `*` deletes the nearest kept character to
#       its left, using a list `stack` and a single join at the end.
#     check: "res == 'df' and stack == ['d', 'f']"
#     notes: append and pop at the end of a list are O(1) and the join is O(n); editing a
#       string instead would copy it each time.
#   - id: join-needs-str
#     title: join on a list of ints
#     drill_type: fix
#     difficulty: easy
#     prompt: |-
#       This raises a TypeError. Fix it so `res` is "3-1-2".
#       ```python
#       res = "-".join(nums)
#       ```
#     check: "res == '3-1-2'"
#     notes: join accepts only strings, so convert each int first; it is still one O(n)
#       pass.
#   - id: prefix-sums
#     title: Precompute prefix sums
#     drill_type: write
#     difficulty: medium
#     prompt: Build `prefix` of length `len(nums) + 1`, where `prefix[i]` is the sum of the
#       first i values, with a loop over `enumerate(nums)`.
#     check: "prefix == [0, 3, 4, 8, 9, 14] and nums == [3, 1, 4, 1, 5]"
#     notes: One O(n) pass, then any range sum is O(1); prefix[0] is the empty prefix.
#   - id: range-sum
#     title: Range sum from prefix sums
#     drill_type: write
#     difficulty: easy
#     prompt: Write `range_sum(l, r)`, the sum of `nums[l]` through `nums[r]` inclusive,
#       in O(1) from `prefix`.
#     check: "all(range_sum(l, r) == sum(nums[l : r + 1]) for l in range(5) for r in
#       range(l, 5))"
#     notes: prefix[r + 1] holds the first r + 1 values; taking away the first l leaves
#       exactly l..r.
#   - id: sort-once-bisect
#     title: Sort once, then binary search
#     drill_type: write
#     difficulty: hard
#     prompt: For each value in `queries`, count the values of `nums` that are at most
#       it, sorting once into `ordered` and then using `bisect_right` to build `res`.
#     check: "res == [3, 0, 5, 3] and ordered == [1, 3, 3, 5, 8] and nums == [5, 1, 3, 3,
#       8]"
#     notes: One O(n log n) sort, then O(log n) per query; sorting inside the loop would
#       cost O(n log n) per query.
#   - id: top-k-heap
#     title: k largest without a full sort
#     drill_type: write
#     difficulty: medium
#     prompt: Set `top` to the k largest values of `nums`, largest first, with `heapq` in
#       O(n log k) instead of sorting everything.
#     check: "top == [9, 7, 5] and nums == [4, 9, 1, 5, 7, 2]"
#     notes: nlargest keeps a heap of only k items while it scans; sorted(nums,
#       reverse=True)[:k] costs O(n log n).
#   - id: slice-copy
#     title: A slice is a copy
#     drill_type: predict
#     difficulty: easy
#     prompt: |-
#       What is `a` after this runs?
#       ```python
#       a = [1, 2, 3, 4]
#       b = a[1:3]
#       b[0] = 9
#       a
#       ```
#     expect: "[1, 2, 3, 4]"
#     notes: A slice copies its k items into a new list, O(k) time and memory, so b is
#       separate from a. Slices inside loops add up.
#   - id: max-window
#     title: Sliding window sum instead of slices
#     drill_type: write
#     difficulty: hard
#     prompt: Write `max_window(nums, k)`, the largest sum of k consecutive values, in
#       O(n) by sliding a running `window` sum instead of summing a slice per window.
#     check: "max_window([1, 4, 2, 10, 2, 3, 1, 0, 20], 4) == 24 and max_window([5], 1)
#       == 5 and max_window([-1, -2, -3], 2) == -3 and max_window([2, 1, 3], 3) == 6 and
#       max_window([3, -9, 1, 1], 2) == 2"
#     notes: Each step adds the value coming in and drops the one going out, O(1); a
#       fresh slice per window is O(k), O(nk) in total.
#   - id: is-pal-two-pointers
#     title: Palindrome check without copies
#     drill_type: write
#     difficulty: hard
#     prompt: Write `is_pal(s)` with two pointers `l, r` moving inward, in O(1) extra
#       space (no slicing or reversed copies).
#     check: 'is_pal("racecar") and is_pal("abba") and is_pal("") and is_pal("a") and not
#       is_pal("ab") and not is_pal("abca") and not is_pal("abcab")'
#     notes: s == s[::-1] is O(n) time but builds an O(n) copy; recursing on s[1:-1]
#       copies at every level, O(n^2) in total.
# ---
import heapq
from bisect import bisect_right
from collections import deque


# @item has-dup-set
def has_dup(nums: list[int]) -> bool:
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False


# @item list-to-set-lookup
# @setup
a = [5, 1, 4, 1, 9]
b = [1, 9, 7]
# @answer
allowed = set(b)
res = [x for x in a if x in allowed]

# @item dict-in-keys
(False, True, True)

# @item deque-popleft
# @setup
nums = [3, 1, 2]
# @answer
q = deque(nums)
first = q.popleft()

# @item bfs-popleft
# @setup
adj = {1: [2, 3], 2: [4], 3: [5], 4: [], 5: []}
# @answer
q = deque([1])
order = []
while q:
    node = q.popleft()
    order.append(node)
    q.extend(adj[node])

# @item join-not-concat
# @setup
words = ["ab", "c", "de"]
# @answer
s = "".join(w.upper() for w in words)
# @alt
s = "".join([w.upper() for w in words])
# @alt
s = "".join(map(str.upper, words))

# @item stars-stack-join
# @setup
s = "ab*c**de*f"
# @answer
stack = []
for ch in s:
    if ch == "*":
        stack.pop()
    else:
        stack.append(ch)
res = "".join(stack)

# @item join-needs-str
# @setup
nums = [3, 1, 2]
# @answer
res = "-".join(map(str, nums))
# @alt
res = "-".join(str(x) for x in nums)

# @item prefix-sums
# @setup
nums = [3, 1, 4, 1, 5]
# @answer
prefix = [0] * (len(nums) + 1)
for i, x in enumerate(nums):
    prefix[i + 1] = prefix[i] + x

# @item range-sum
# @setup
nums = [3, 1, 4, 1, 5]
prefix = [0, 3, 4, 8, 9, 14]


# @answer
def range_sum(l: int, r: int) -> int:
    return prefix[r + 1] - prefix[l]


# @item sort-once-bisect
# @setup
nums = [5, 1, 3, 3, 8]
queries = [3, 0, 10, 4]
# @answer
ordered = sorted(nums)
res = [bisect_right(ordered, x) for x in queries]

# @item top-k-heap
# @setup
nums = [4, 9, 1, 5, 7, 2]
k = 3
# @answer
top = heapq.nlargest(k, nums)

# @item slice-copy
[1, 2, 3, 4]


# @item max-window
def max_window(nums: list[int], k: int) -> int:
    window = best = sum(nums[:k])
    for i in range(k, len(nums)):
        window += nums[i] - nums[i - k]
        best = max(best, window)
    return best


# @item is-pal-two-pointers
def is_pal(s: str) -> bool:
    l, r = 0, len(s) - 1
    while l < r:
        if s[l] != s[r]:
            return False
        l += 1
        r -= 1
    return True


# @tests
