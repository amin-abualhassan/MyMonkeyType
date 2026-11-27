# ---
# id: lc.reorder-list
# title: Reorder List
# kind: problem
# topics: [linked-list]
# patterns: [fast-slow-pointers, in-place]
# structures: [linked-list]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 143, slug: reorder-list}
# related: [lc.reverse-linked-list, lc.middle-of-the-linked-list]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Rearrange a non-empty singly linked list in place so it alternates between
#   the front and the back: first node, last node, second node, second-to-last node,
#   and so on. Move nodes rather than values; nothing is returned.
# notes: Three steps. Find the middle with slow and fast pointers, cut the list there
#   and reverse the second half, then interleave the two halves one node at a time.
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def reorderList(self, head: Optional[ListNode]) -> None:
        # @prefill-end
        # @type-start
        slow, fast = head, head.next
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
        prev, cur = None, slow.next
        slow.next = None  # @blank
        while cur:
            nxt = cur.next
            cur.next = prev
            prev = cur
            cur = nxt
        first, second = head, prev
        while second:
            nxt1, nxt2 = first.next, second.next
            first.next = second  # @blank
            second.next = nxt1  # @blank
            first, second = nxt1, nxt2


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


def run(values):
    head = build(values)
    assert Solution().reorderList(head) is None
    return to_list(head)


def test_reorders():
    assert run([1, 2, 3, 4, 5]) == [1, 5, 2, 4, 3]
    assert run([10, 20, 30, 40, 50, 60]) == [10, 60, 20, 50, 30, 40]
    assert run([7, 7, 8]) == [7, 8, 7]


def test_edges():
    assert run([9]) == [9]
    assert run([1, 2]) == [1, 2]
    assert run([1, 2, 3]) == [1, 3, 2]
    assert run([1, 2, 3, 4]) == [1, 4, 2, 3]


def test_moves_nodes():
    head = build([1, 2, 3])
    last = head.next.next
    middle = head.next
    Solution().reorderList(head)
    assert head.next is last
    assert last.next is middle
    assert middle.next is None


def brute_reorder(values):
    out = []
    l, r = 0, len(values) - 1
    while l <= r:
        out.append(values[l])
        if l != r:
            out.append(values[r])
        l += 1
        r -= 1
    return out


def test_random_against_brute():
    rng = random.Random(143)
    for _ in range(300):
        values = [rng.randint(0, 9) for _ in range(rng.randint(1, 10))]
        assert run(values) == brute_reorder(values)
