# ---
# id: lc.reverse-linked-list.resolve-iterative
# title: "Reverse Linked List (re-solve: iterative with prev and cur)"
# kind: problem
# topics: [linked-list]
# patterns: [in-place]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 206, slug: reverse-linked-list}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.reverse-linked-list
# drill_type: resolve
# recall: true
# requires: [While]
# prompt: Re-solve Reverse Linked List from a blank editor, in this style - a loop with
#   prev and cur that saves cur.next in nxt, points cur back at prev, then steps both
#   forward; prev is the new head.
# notes: Constant extra space and no recursion depth to worry about. The only trap is
#   the order - save cur.next before overwriting it.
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
            cur.next = prev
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


def node_list(head):
    out = []
    while head:
        out.append(head)
        head = head.next
    return out


def test_edges():
    assert Solution().reverseList(None) is None
    assert run([9]) == [9]
    assert run([4, 8]) == [8, 4]
    assert run([0, -1, 0]) == [0, -1, 0]


def test_reuses_the_same_nodes():
    head = build([2, 4, 6, 8])
    nodes = node_list(head)
    res = Solution().reverseList(head)
    assert res is nodes[-1]
    assert head.next is None
    assert node_list(res) == nodes[::-1]


def brute_reverse(values):
    return list(reversed(values))


def test_random_against_brute():
    rng = random.Random(2061)
    for _ in range(300):
        values = [rng.randint(-9, 9) for _ in range(rng.randint(0, 10))]
        assert run(values) == brute_reverse(values)
