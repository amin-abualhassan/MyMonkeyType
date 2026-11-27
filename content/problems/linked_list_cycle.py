# ---
# id: lc.linked-list-cycle
# title: Linked List Cycle
# kind: problem
# topics: [linked-list, cycle]
# patterns: [fast-slow-pointers]
# structures: [linked-list]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 141, slug: linked-list-cycle}
# related: [pattern.fast-slow-pointers]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: Decide whether following next pointers from the head of a singly linked list
#   ever brings you back to a node you already passed, meaning the list loops forever
#   instead of ending. Use constant extra memory.
# notes: Floyd's tortoise and hare. Slow moves one step, fast two; inside a loop fast
#   gains one node per step and must land on slow. Compare nodes with `is`, not values.
# blanks: ["slow is fast"]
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


def test_cycles():
    assert check([3, 2, 0, -4], 1) is True
    assert check([5, 6], 0) is True
    assert check([1, 2, 3, 4, 5], 4) is True


def test_no_cycle():
    assert check([], -1) is False
    assert check([1], -1) is False
    assert check([1, 2, 3], -1) is False
    assert check([7, 7, 7, 7], -1) is False


def test_single_node_loop():
    assert check([1], 0) is True


def brute_has_cycle(head):
    seen = set()
    while head:
        if id(head) in seen:
            return True
        seen.add(id(head))
        head = head.next
    return False


def test_random_against_brute():
    rng = random.Random(141)
    for _ in range(300):
        n = rng.randint(0, 8)
        values = [rng.randint(0, 3) for _ in range(n)]
        pos = rng.randint(-1, n - 1)
        head = build(values, pos)
        assert Solution().hasCycle(head) == brute_has_cycle(head)
