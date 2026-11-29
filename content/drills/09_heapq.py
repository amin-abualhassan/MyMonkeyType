# ---
# id: drill.heapq
# title: heapq
# kind: drill
# topics: [heap]
# structures: [heap]
# difficulty: medium
# notes: heapq keeps a min-heap in a plain list. Only heap[0] has a fixed place; push
#   tuples to order by priority.
# items:
#   - id: heapify-peek
#     title: Heapify in place, then peek
#     drill_type: write
#     difficulty: easy
#     prompt: Turn `nums` into a min-heap in place, then read its smallest value into
#       `smallest` without removing it.
#     check: "smallest == 1 and sorted(nums) == [1, 2, 3, 5, 8, 9]
#       and all(nums[(i - 1) // 2] <= nums[i] for i in range(1, 6))"
#     notes: heapify is O(n) and returns None; heap[0] is always the minimum, read in
#       O(1).
#   - id: push-pop
#     title: Push and pop
#     drill_type: write
#     difficulty: easy
#     prompt: Push 1 and then 4 onto the min-heap `heap`, then pop its smallest value
#       into `x`.
#     check: "x == 1 and sorted(heap) == [3, 4, 5, 6] and heap[0] == 3"
#     notes: heappush and heappop are O(log n) and keep the list a valid heap.
#   - id: last-slot
#     title: The last slot is not the maximum
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       heap = []
#       for x in [4, 1, 7, 3]:
#           heapq.heappush(heap, x)
#       (heap[0], heap[-1])
#       ```
#     expect: "(1, 4)"
#     notes: Pushing 3 sifts it above 4, so 4 ends in the last slot. Only heap[0] has
#       a fixed place; heap[-1] is just the last leaf.
#   - id: max-heap-negation
#     title: Max-heap by negation
#     drill_type: write
#     difficulty: medium
#     prompt: Build a max-heap `heap` from `nums` by negating the values, then pop the
#       largest value into `largest` as a positive number.
#     check: "largest == 9 and sorted(heap) == [-7, -4, -2] and heap[0] == -7
#       and nums == [4, 9, 2, 7]"
#     notes: heapq has no max-heap; store -x and negate again on the way out.
#   - id: tuple-order
#     title: How tuples order in a heap
#     drill_type: predict
#     difficulty: medium
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       heap = [(2, "b"), (1, "z"), (2, "a")]
#       heapq.heapify(heap)
#       [heapq.heappop(heap)[1] for _ in range(3)]
#       ```
#     expect: "['z', 'a', 'b']"
#     notes: Tuples compare field by field, so equal priorities fall through to the
#       next field.
#   - id: tie-breaker-counter
#     title: Tie-breaker for items that can't be compared
#     drill_type: fix
#     difficulty: hard
#     prompt: |-
#       Pushing `(priority, job)` raises `TypeError` as soon as two priorities tie,
#       because the dicts get compared. Fix the loop so equal priorities pop in the
#       order they were pushed.
#       ```python
#       for pri, job in jobs:
#           heapq.heappush(heap, (pri, job))
#       ```
#     check: "[heapq.heappop(heap)[-1]['id'] for _ in range(4)] == ['y', 'w', 'x', 'z']
#       and not heap"
#     notes: A unique counter between priority and item settles every tie before the
#       item is compared, and keeps ties first in, first out.
#   - id: nlargest-key
#     title: nlargest with a key
#     drill_type: write
#     difficulty: medium
#     prompt: Get the 2 longest words of `words`, longest first, with `heapq.nlargest`
#       and a `key`.
#     expect: "['cherries', 'banana']"
#     notes: O(n log k); the result is a list sorted best first, and the key works as
#       in sorted.
#   - id: nsmallest-key
#     title: nsmallest with a key
#     drill_type: write
#     difficulty: medium
#     prompt: Get the 2 points of `points` closest to the origin, closest first, with
#       `heapq.nsmallest` and a `key` on the squared distance.
#     expect: "[(1, -1), (-2, 2)]"
#     notes: The squared distance orders points like the distance and needs no sqrt.
#   - id: heapreplace
#     title: Replace the root in one call
#     drill_type: write
#     difficulty: medium
#     prompt: Pop the smallest value of `heap` into `old` and push `x` in its place,
#       with one heapq call.
#     check: "old == 2 and sorted(heap) == [1, 5, 9] and heap[0] == 1"
#     notes: heapreplace pops before it pushes (even when x is smaller); one sift
#       instead of two.
#   - id: pushpop-vs-replace
#     title: heappushpop versus heapreplace
#     drill_type: predict
#     difficulty: hard
#     prompt: |-
#       What does this evaluate to?
#       ```python
#       heap = [3, 5, 7]
#       a = heapq.heappushpop(heap, 1)
#       b = heapq.heapreplace(heap, 1)
#       (a, b, heap)
#       ```
#     expect: "(1, 3, [1, 5, 7])"
#     notes: heappushpop pushes first, so a value smaller than the root comes straight
#       back; heapreplace pops first, so the root always leaves.
#   - id: top-k
#     title: Top k with a size-k min-heap
#     drill_type: write
#     difficulty: medium
#     patterns: [top-k]
#     prompt: Collect the `k` largest values of `nums` in `heap`, a min-heap kept at
#       size `k` as you go.
#     check: "sorted(heap) == [5, 7, 9] and heap[0] == 5 and nums == [5, 1, 9, 3, 7, 2]"
#     notes: O(n log k). The root is the weakest of the kept k, so it is the one
#       evicted; at the end heap[0] is the k-th largest.
#   - id: kth-largest
#     title: K-th largest in one expression
#     drill_type: write
#     difficulty: medium
#     patterns: [top-k]
#     prompt: Find the `k`-th largest value of `nums` (duplicates count) in one
#       expression with `heapq`.
#     expect: "8"
#     notes: nlargest returns the top k best first, so the last one is the k-th; O(n
#       log k).
#   - id: merge-builtin
#     title: heapq.merge
#     drill_type: write
#     difficulty: easy
#     prompt: Merge the sorted lists in `lists` into one sorted list in one expression
#       with `heapq.merge`.
#     expect: "[1, 2, 3, 4, 6, 9]"
#     notes: heapq.merge takes the lists as separate arguments and returns a lazy
#       iterator.
#   - id: merge-k-sorted
#     title: Merge k sorted lists with a heap
#     drill_type: write
#     difficulty: hard
#     prompt: Merge the sorted lists in `lists` into `res` with a heap of `(value, list
#       index, position)` tuples, without `heapq.merge` or sorting.
#     check: "res == [0, 1, 2, 3, 4, 5, 7, 8, 9] and heap == []
#       and lists == [[1, 4, 7], [], [2, 5], [0, 3, 8, 9]]"
#     notes: O(N log k). The heap holds one candidate per list; skip empty lists, and
#       the list index settles ties.
#   - id: push-loop-to-heapify
#     title: Pushes in a loop to heapify
#     drill_type: translate
#     difficulty: medium
#     prompt: |-
#       Build the same heap in O(n) with `heapify`, leaving `nums` unchanged.
#       ```python
#       heap = []
#       for x in nums:
#           heapq.heappush(heap, x)
#       ```
#     check: "sorted(heap) == [1, 2, 5, 6, 8] and nums == [5, 8, 1, 6, 2]
#       and all(heap[(i - 1) // 2] <= heap[i] for i in range(1, 5))"
#     notes: n pushes cost O(n log n) while heapify is O(n); it works in place, so
#       copy first.
# ---
import heapq
from itertools import count

# @item heapify-peek
# @setup
nums = [5, 3, 8, 1, 9, 2]
# @answer
heapq.heapify(nums)
smallest = nums[0]

# @item push-pop
# @setup
heap = [3, 6, 5]
# @answer
heapq.heappush(heap, 1)
heapq.heappush(heap, 4)
x = heapq.heappop(heap)

# @item last-slot
(1, 4)

# @item max-heap-negation
# @setup
nums = [4, 9, 2, 7]
# @answer
heap = [-x for x in nums]
heapq.heapify(heap)
largest = -heapq.heappop(heap)

# @item tuple-order
["z", "a", "b"]

# @item tie-breaker-counter
# @setup
jobs = [(2, {"id": "x"}), (1, {"id": "y"}), (2, {"id": "z"}), (1, {"id": "w"})]
heap = []
# @answer
for i, (pri, job) in enumerate(jobs):
    heapq.heappush(heap, (pri, i, job))
# @alt
order = count()
for pri, job in jobs:
    heapq.heappush(heap, (pri, next(order), job))

# @item nlargest-key
# @setup
words = ["kiwi", "banana", "fig", "cherries", "apple"]
# @answer
heapq.nlargest(2, words, key=len)

# @item nsmallest-key
# @setup
points = [(3, 1), (1, -1), (-2, 2), (0, 5), (-4, -3)]
# @answer
heapq.nsmallest(2, points, key=lambda p: p[0] ** 2 + p[1] ** 2)
# @alt
heapq.nsmallest(2, points, key=lambda p: p[0] * p[0] + p[1] * p[1])

# @item heapreplace
# @setup
heap = [2, 5, 9]
x = 1
# @answer
old = heapq.heapreplace(heap, x)

# @item pushpop-vs-replace
(1, 3, [1, 5, 7])

# @item top-k
# @setup
nums = [5, 1, 9, 3, 7, 2]
k = 3
# @answer
heap = []
for x in nums:
    heapq.heappush(heap, x)
    if len(heap) > k:
        heapq.heappop(heap)
# @alt
heap = []
for x in nums:
    if len(heap) < k:
        heapq.heappush(heap, x)
    else:
        heapq.heappushpop(heap, x)

# @item kth-largest
# @setup
nums = [7, 3, 9, 3, 8, 1, 9]
k = 3
# @answer
heapq.nlargest(k, nums)[-1]
# @alt
heapq.nlargest(k, nums)[k - 1]

# @item merge-builtin
# @setup
lists = [[2, 6], [1, 3, 9], [4]]
# @answer
list(heapq.merge(*lists))

# @item merge-k-sorted
# @setup
lists = [[1, 4, 7], [], [2, 5], [0, 3, 8, 9]]
# @answer
heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
heapq.heapify(heap)
res = []
while heap:
    val, i, j = heapq.heappop(heap)
    res.append(val)
    if j + 1 < len(lists[i]):
        heapq.heappush(heap, (lists[i][j + 1], i, j + 1))

# @item push-loop-to-heapify
# @setup
nums = [5, 8, 1, 6, 2]
# @answer
heap = nums[:]
heapq.heapify(heap)
# @alt
heap = list(nums)
heapq.heapify(heap)
# @alt
heap = nums.copy()
heapq.heapify(heap)

# @tests
