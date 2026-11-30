# ---
# id: lc.linked-list-cycle.resolve-floyd
# title: "Linked List Cycle (re-solve: Floyd's slow and fast pointers)"
# kind: problem
# topics: [linked-list, cycle]
# patterns: [fast-slow-pointers]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 141, slug: linked-list-cycle}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.linked-list-cycle
# drill_type: resolve
# recall: true
# forbids: [set]
# prompt: Re-solve Linked List Cycle from a blank editor, in this style - Floyd's slow
#   and fast pointers. Both start at head; while fast and fast.next exist, slow moves
#   one node and fast two, and landing on the same node means a loop.
# notes: O(1) extra memory. Inside a loop fast closes the gap by one node per step, so
#   it cannot jump over slow. Compare nodes with `is`, and guard fast.next first.
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def hasCycle(self, head: Optional[ListNode]) -> bool:
        # @prefill-end
        # @type-start
        slow = fast = head
        while fast and fast.next:
            slow = slow.next
            fast = fast.next.next
            if slow is fast:
                return True
        return False


# @type-end


# @tests
def build(values, pos):
    nodes = [ListNode(v) for v in values]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    if nodes and pos >= 0:
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None


def check(values, pos):
    return Solution().hasCycle(build(values, pos))


def test_edges():
    assert Solution().hasCycle(None) is False
    assert check([6], -1) is False
    assert check([6], 0) is True
    assert check([6, 7], -1) is False
    assert check([6, 7], 1) is True


def test_long_tail_before_the_loop():
    assert check(list(range(50)), 25) is True
    assert check(list(range(50)), 49) is True
    assert check(list(range(51)), -1) is False


def brute_has_cycle(head, n):
    cur = head
    for _ in range(n):
        if cur is None:
            return False
        cur = cur.next
    return cur is not None


def test_random_against_brute():
    rng = random.Random(1412)
    for _ in range(300):
        n = rng.randint(0, 9)
        values = [rng.randint(0, 2) for _ in range(n)]
        head = build(values, rng.randint(-1, n - 1))
        assert Solution().hasCycle(head) == brute_has_cycle(head, n)
