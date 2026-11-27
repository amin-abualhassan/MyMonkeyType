# ---
# id: lc.add-two-numbers
# title: Add Two Numbers
# kind: problem
# topics: [linked-list, math]
# patterns: [simulation]
# structures: [linked-list]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 2, slug: add-two-numbers}
# complexity: {time: "O(max(n, m))", space: "O(max(n, m))"}
# prompt: Two non-negative whole numbers are stored as non-empty linked lists of
#   digits, ones digit first, with no leading zeros (other than 0 itself). Produce
#   their sum as a new list in the same least-significant-first form.
# notes: Add digit by digit like on paper, keeping a carry, and loop while either list
#   or the carry is left, so a final carry still makes one more node.
# ---
import random
from typing import Optional


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


# @prefill-start
class Solution:
    def addTwoNumbers(
        self, l1: Optional[ListNode], l2: Optional[ListNode]
    ) -> Optional[ListNode]:
        # @prefill-end
        # @type-start
        dummy = cur = ListNode()
        carry = 0
        while l1 or l2 or carry:  # @blank
            v1 = l1.val if l1 else 0
            v2 = l2.val if l2 else 0
            carry, digit = divmod(v1 + v2 + carry, 10)  # @blank
            cur.next = ListNode(digit)
            cur = cur.next
            l1 = l1.next if l1 else None
            l2 = l2.next if l2 else None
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


def digits(num):
    return [int(ch) for ch in reversed(str(num))]


def add(a, b):
    return to_list(Solution().addTwoNumbers(build(digits(a)), build(digits(b))))


def test_adds():
    assert add(321, 465) == digits(786)
    assert add(58, 67) == digits(125)
    assert add(1000, 23) == digits(1023)


def test_edges():
    assert add(0, 0) == [0]
    assert add(0, 7) == [7]
    assert add(999, 1) == [0, 0, 0, 1]
    assert add(5, 5) == [0, 1]


def brute_add(a, b):
    return digits(a + b)


def test_random_against_brute():
    rng = random.Random(2)
    for _ in range(300):
        a = rng.randint(0, 10 ** rng.randint(1, 8))
        b = rng.randint(0, 10 ** rng.randint(1, 8))
        assert add(a, b) == brute_add(a, b)
