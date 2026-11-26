# ---
# id: lc.merge-k-sorted-lists
# title: Merge k Sorted Lists
# kind: problem
# topics: [linked-list, heap]
# structures: [linked-list, heap]
# difficulty: hard
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 23, slug: merge-k-sorted-lists}
# complexity: {time: "O(N log k)", space: "O(k)"}
# prompt: You get a list of k linked lists, each already sorted ascending (some may be
#   empty). Splice all their nodes into one ascending linked list and return its
#   head.
# notes: Keep one node per list in a min-heap of (val, list index, node); the index
#   breaks ties so nodes are never compared. Pop the smallest, link it, push its next.
# ---
import heapq
from typing import List, Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def mergeKLists(self, lists: List[Optional[ListNode]]) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        heap = []
        for i, node in enumerate(lists):
            if node:
                heapq.heappush(heap, (node.val, i, node))
        dummy = cur = ListNode()
        while heap:
            _, i, node = heapq.heappop(heap)
            cur.next = node
            cur = node
            if node.next:
                heapq.heappush(heap, (node.next.val, i, node.next))
        return dummy.next


# @type-end


# @tests
def build(values):
    dummy = cur = ListNode()
    for v in values:
        cur.next = ListNode(v)
        cur = cur.next
    return dummy.next


def to_list(head):
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out


def merge(*lists):
    return to_list(Solution().mergeKLists([build(v) for v in lists]))


def test_merges():
    assert merge([1, 4, 9], [2, 3, 10], [0, 8]) == [0, 1, 2, 3, 4, 8, 9, 10]
    assert merge([-3, 5], [-7, -3, 6]) == [-7, -3, -3, 5, 6]
    assert merge([2, 2], [2], [2, 2]) == [2, 2, 2, 2, 2]


def test_edges():
    assert merge() == []
    assert merge([], []) == []
    assert merge([], [4, 7], []) == [4, 7]
    assert merge([1, 2, 3]) == [1, 2, 3]


def test_reuses_nodes():
    a = build([1, 5])
    b = build([3])
    head = Solution().mergeKLists([a, b])
    assert head is a
    assert head.next is b
    assert to_list(head) == [1, 3, 5]
