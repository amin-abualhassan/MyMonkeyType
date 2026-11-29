# ---
# id: lc.reverse-linked-list.resolve-recursive
# title: "Reverse Linked List (re-solve: recursive)"
# kind: problem
# topics: [linked-list, recursion]
# patterns: [recursion]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 206, slug: reverse-linked-list}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.reverse-linked-list
# drill_type: resolve
# recall: true
# forbids: [While]
# prompt: Re-solve Reverse Linked List from a blank editor, in this style - recursively.
#   Reverse everything after head first, then hang head behind its old next node and
#   cut head's own link; return the new head found by the deepest call.
# notes: Short, but the call stack holds one frame per node (O(n) space, and Python's
#   recursion limit on very long lists). head.next.next = head turns the link around;
#   head.next = None stops the old first node from pointing forward.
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
        if not head or not head.next:
            return head
        new_head = self.reverseList(head.next)
        head.next.next = head
        head.next = None
        return new_head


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


def test_edges():
    assert Solution().reverseList(None) is None
    node = ListNode(5)
    assert Solution().reverseList(node) is node
    assert node.next is None
    assert run([3, 1]) == [1, 3]


def test_cuts_the_old_links():
    head = build([7, 8, 9])
    tail = head.next.next
    res = Solution().reverseList(head)
    assert res is tail
    assert head.next is None
    assert to_list(res) == [9, 8, 7]


def test_a_few_hundred_nodes():
    assert run(list(range(400))) == list(range(399, -1, -1))


def brute_reverse(values):
    return list(reversed(values))


def test_random_against_brute():
    rng = random.Random(2062)
    for _ in range(300):
        values = [rng.randint(-9, 9) for _ in range(rng.randint(0, 10))]
        assert run(values) == brute_reverse(values)
