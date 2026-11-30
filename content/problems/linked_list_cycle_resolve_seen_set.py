# ---
# id: lc.linked-list-cycle.resolve-seen-set
# title: "Linked List Cycle (re-solve: a set of seen nodes)"
# kind: problem
# topics: [linked-list, cycle, hashing]
# patterns: [hashing]
# structures: [linked-list, set]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 141, slug: linked-list-cycle}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.linked-list-cycle
# drill_type: resolve
# recall: true
# requires: [set]
# prompt: Re-solve Linked List Cycle from a blank editor, in this style - walk the list
#   with cur and keep a set of the nodes already visited. Meeting a node that is already
#   in the set means a loop; reaching None means the list ends.
# notes: Nodes hash by identity, so the set holds the nodes themselves, never their
#   values (equal values are not a loop). Simpler than Floyd's, but O(n) extra memory.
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
        seen = set()
        cur = head
        while cur:
            if cur in seen:
                return True
            seen.add(cur)
            cur = cur.next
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
    assert check([4], -1) is False
    assert check([4], 0) is True


def test_equal_values_are_not_a_loop():
    assert check([2, 2, 2, 2], -1) is False
    assert check([2, 2, 2, 2], 3) is True
    assert check([1, 2, 3], 0) is True


def brute_has_cycle(head, n):
    cur = head
    for _ in range(n):
        if cur is None:
            return False
        cur = cur.next
    return cur is not None


def test_random_against_brute():
    rng = random.Random(1411)
    for _ in range(300):
        n = rng.randint(0, 9)
        values = [rng.randint(0, 2) for _ in range(n)]
        head = build(values, rng.randint(-1, n - 1))
        assert Solution().hasCycle(head) == brute_has_cycle(head, n)
