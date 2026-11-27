# ---
# id: lc.merge-two-sorted-lists
# title: Merge Two Sorted Lists
# kind: problem
# topics: [linked-list, sorting]
# patterns: [two-pointers]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 21, slug: merge-two-sorted-lists}
# related: [lc.merge-k-sorted-lists, algo.sort.merge-sort]
# complexity: {time: "O(n + m)", space: "O(1)"}
# prompt: Two singly linked lists are each sorted from small to large, and either may
#   be empty. Weave their nodes together into a single sorted list, reusing the nodes
#   rather than creating new ones, and return its head.
# notes: A dummy node removes the special case for the first node. Take the smaller
#   head each step; when one list runs out, hang the rest of the other one on the end.
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def mergeTwoLists(
        self, list1: Optional[ListNode], list2: Optional[ListNode]
    ) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        dummy = cur = ListNode()
        while list1 and list2:
            if list1.val <= list2.val:
                cur.next = list1
                list1 = list1.next
            else:
                cur.next = list2
                list2 = list2.next
            cur = cur.next
        cur.next = list1 or list2  # @blank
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


def merge(a, b):
    return to_list(Solution().mergeTwoLists(build(a), build(b)))


def test_merges():
    assert merge([2, 5, 8], [1, 6, 9, 12]) == [1, 2, 5, 6, 8, 9, 12]
    assert merge([-4, -1], [-3, 0, 2]) == [-4, -3, -1, 0, 2]
    assert merge([3, 3, 7], [3, 4]) == [3, 3, 3, 4, 7]


def test_edges():
    assert merge([], []) == []
    assert merge([], [5]) == [5]
    assert merge([1, 2, 3], []) == [1, 2, 3]
    assert merge([10, 11], [1, 2]) == [1, 2, 10, 11]


def test_reuses_nodes_and_is_stable():
    a = build([1, 4])
    b = build([1, 2])
    head = Solution().mergeTwoLists(a, b)
    assert head is a
    assert head.next is b
    assert to_list(head) == [1, 1, 2, 4]


def brute_merge(a, b):
    return sorted(a + b)


def test_random_against_brute():
    rng = random.Random(21)
    for _ in range(300):
        a = sorted(rng.randint(-6, 6) for _ in range(rng.randint(0, 6)))
        b = sorted(rng.randint(-6, 6) for _ in range(rng.randint(0, 6)))
        assert merge(a, b) == brute_merge(a, b)
