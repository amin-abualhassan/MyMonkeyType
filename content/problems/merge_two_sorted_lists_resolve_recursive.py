# ---
# id: lc.merge-two-sorted-lists.resolve-recursive
# title: "Merge Two Sorted Lists (re-solve: recursive)"
# kind: problem
# topics: [linked-list, sorting, recursion]
# patterns: [recursion]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 21, slug: merge-two-sorted-lists}
# complexity: {time: "O(n + m)", space: "O(n + m)"}
# variant_of: lc.merge-two-sorted-lists
# drill_type: resolve
# recall: true
# forbids: [While]
# prompt: Re-solve Merge Two Sorted Lists from a blank editor, in this style -
#   recursively. If either list is empty return the other; otherwise keep the smaller
#   head (the first list's on ties), set its next to the merge of the rest, return it.
# notes: No dummy and no loop, but one stack frame per node merged, so O(n + m) space
#   and Python's recursion limit on long lists. Using <= keeps equal values in order.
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
        if not list1 or not list2:
            return list1 or list2
        if list1.val <= list2.val:
            list1.next = self.mergeTwoLists(list1.next, list2)
            return list1
        list2.next = self.mergeTwoLists(list1, list2.next)
        return list2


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
    assert merge([4], []) == [4]
    assert merge([], [-1, 0]) == [-1, 0]
    assert merge([10, 20], [1, 2, 3]) == [1, 2, 3, 10, 20]


def test_ties_keep_list_order():
    a = build([3, 3])
    b = build([3])
    head = Solution().mergeTwoLists(a, b)
    assert head is a
    assert head.next is a.next
    assert head.next.next is b
    assert to_list(head) == [3, 3, 3]


def test_a_few_hundred_nodes():
    evens = list(range(0, 300, 2))
    odds = list(range(1, 300, 2))
    assert merge(evens, odds) == list(range(300))


def brute_merge(a, b):
    return sorted(a + b)


def test_random_against_brute():
    rng = random.Random(212)
    for _ in range(300):
        a = sorted(rng.randint(-5, 5) for _ in range(rng.randint(0, 6)))
        b = sorted(rng.randint(-5, 5) for _ in range(rng.randint(0, 6)))
        assert merge(a, b) == brute_merge(a, b)
