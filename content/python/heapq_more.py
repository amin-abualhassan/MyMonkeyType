# ---
# id: py.heapq-more
# title: heapq beyond push and pop
# kind: idiom
# topics: [heap, collections]
# structures: [heap]
# difficulty: easy
# sources: [core]
# related: [py.heapq]
# items:
#   - id: heapify-nlargest
#     title: heapify, nlargest and nsmallest
#     patterns: [top-k]
#     complexity: {time: "O(n) heapify, O(n log k) nlargest", space: "O(n)"}
#     notes: heapify works in place in O(n) and returns None; heap[0] is the minimum but
#       the list is not sorted. nlargest and nsmallest take key= and return sorted lists.
#   - id: pushpop-replace
#     title: heappushpop versus heapreplace
#     tags: [gotcha]
#     complexity: {time: "O(log n)", space: "O(1)"}
#     notes: heappushpop pushes first, so it hands back the new item when that is the
#       smallest (the keep-k-largest step). heapreplace pops first, so it can return an
#       item larger than the one it pushed, and it raises on an empty heap.
# ---
import heapq

nums = [5, 1, 8, 3, 9, 2]
points = [(3, 4), (1, 1), (-2, 0), (0, 5)]

# @item heapify-nlargest
heap = nums[:]
heapq.heapify(heap)
low = heap[0]
top3 = heapq.nlargest(3, nums)
near2 = heapq.nsmallest(2, points, key=lambda p: p[0] ** 2 + p[1] ** 2)

# @item pushpop-replace
h = [4, 7, 9]
kept = heapq.heappushpop(h, 2)
popped = heapq.heapreplace(h, 2)


# @tests
def test_heapify_nlargest():
    assert low == 1
    assert sorted(heap) == sorted(nums)
    assert all(heap[(i - 1) // 2] <= heap[i] for i in range(1, len(heap)))
    assert top3 == [9, 8, 5]
    assert near2 == [(1, 1), (-2, 0)]
    assert heapq.heapify([]) is None
    assert heapq.nlargest(5, [2, 1]) == [2, 1]


def test_pushpop_replace():
    assert kept == 2
    assert popped == 4
    assert h[0] == 2 and sorted(h) == [2, 7, 9]
    assert heapq.heappushpop([], 3) == 3
    try:
        heapq.heapreplace([], 3)
        raised = False
    except IndexError:
        raised = True
    assert raised
