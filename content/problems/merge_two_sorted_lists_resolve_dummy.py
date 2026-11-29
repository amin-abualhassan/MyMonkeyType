# ---
# id: lc.merge-two-sorted-lists.resolve-dummy
# title: "Merge Two Sorted Lists (re-solve: a dummy node)"
# kind: problem
# topics: [linked-list, sorting]
# patterns: [two-pointers]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 21, slug: merge-two-sorted-lists}
# complexity: {time: "O(n + m)", space: "O(1)"}
# variant_of: lc.merge-two-sorted-lists
# drill_type: resolve
# recall: true
# requires: [ListNode]
# prompt: Re-solve Merge Two Sorted Lists from a blank editor, in this style - a dummy
#   node and a cur pointer. Attach the smaller head each step (the first list's on
#   ties), then hang whatever is left of the other list on the end; return dummy.next.
# notes: The dummy gives the first real node a predecessor, so the head needs no special
#   case. O(1) extra space, and `cur.next = list1 or list2` finishes in one step.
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
        cur.next = list1 or list2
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


def test_edges():
    assert Solution().mergeTwoLists(None, None) is None
    assert merge([], [0]) == [0]
    assert merge([-5], []) == [-5]
    assert merge([1, 2], [5, 6]) == [1, 2, 5, 6]
    assert merge([7, 9], [-3, 8]) == [-3, 7, 8, 9]


def test_ties_take_the_first_list():
    a = build([2])
    b = build([2])
    head = Solution().mergeTwoLists(a, b)
    assert head is a
    assert head.next is b
    assert b.next is None


def brute_merge(a, b):
    return sorted(a + b)


def test_random_against_brute():
    rng = random.Random(211)
    for _ in range(300):
        a = sorted(rng.randint(-5, 5) for _ in range(rng.randint(0, 6)))
        b = sorted(rng.randint(-5, 5) for _ in range(rng.randint(0, 6)))
        assert merge(a, b) == brute_merge(a, b)
