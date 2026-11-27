# ---
# id: lc.reverse-linked-list
# title: Reverse Linked List
# kind: problem
# topics: [linked-list]
# patterns: [in-place]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 206, slug: reverse-linked-list}
# related: [ds.linked-list, lc.reverse-nodes-in-k-group]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Flip the direction of a singly linked list so the last node becomes the
#   first, by relinking the existing nodes, and hand back the new head. An empty list
#   stays empty.
# notes: Save cur.next before you overwrite it, point cur back at prev, then step both
#   forward. When cur runs off the end, prev is the new head.
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        prev, cur = None, head
        while cur:
            nxt = cur.next
            cur.next = prev  # @blank
            prev = cur
            cur = nxt
        return prev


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
    return to_list(Solution().reverseList(build(values)))


def test_reverses():
    assert run([3, 1, 4, 1, 5]) == [5, 1, 4, 1, 3]
    assert run([-2, 0, 7]) == [7, 0, -2]
    assert run([6, 6]) == [6, 6]


def test_edges():
    assert Solution().reverseList(None) is None
    assert run([42]) == [42]
    assert run([1, 2]) == [2, 1]


def test_relinks_nodes():
    head = build([10, 20, 30])
    tail = head.next.next
    res = Solution().reverseList(head)
    assert res is tail
    assert head.next is None
    assert to_list(res) == [30, 20, 10]


def brute_reverse(values):
    return values[::-1]


def test_random_against_brute():
    rng = random.Random(206)
    for _ in range(300):
        values = [rng.randint(-5, 5) for _ in range(rng.randint(0, 9))]
        assert run(values) == brute_reverse(values)
