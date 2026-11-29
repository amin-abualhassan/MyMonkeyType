# ---
# id: lc.implement-queue-using-stacks.resolve-amortized
# title: "Implement Queue using Stacks (re-solve: amortized in-stack and out-stack)"
# kind: problem
# topics: [stack, queue, design]
# patterns: [design]
# structures: [stack, queue]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 232, slug: implement-queue-using-stacks}
# complexity: {time: "amortized O(1) per operation", space: "O(n)"}
# variant_of: lc.implement-queue-using-stacks
# drill_type: resolve
# recall: true
# requires: [If]
# prompt: Re-solve Implement Queue using Stacks from a blank editor, in this style -
#   push onto in_stack, serve pop and peek from out_stack, and refill out_stack from
#   in_stack (which reverses the order) only when out_stack is empty.
# notes: Each item moves from in_stack to out_stack once, so every call is amortized
#   O(1). Refilling while out_stack still holds items would bury older ones.
# ---
import random
from collections import deque


# @prefill-start
class MyQueue:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.in_stack = []
        self.out_stack = []

    def push(self, x: int) -> None:
        self.in_stack.append(x)

    def pop(self) -> int:
        self.peek()
        return self.out_stack.pop()

    def peek(self) -> int:
        if not self.out_stack:
            while self.in_stack:
                self.out_stack.append(self.in_stack.pop())
        return self.out_stack[-1]

    def empty(self) -> bool:
        return not self.in_stack and not self.out_stack


# @type-end


# @tests
def play(ops):
    mq = MyQueue()
    out = []
    for op, val in ops:
        if op == "push":
            mq.push(val)
        elif op == "pop":
            out.append(mq.pop())
        elif op == "peek":
            out.append(mq.peek())
        else:
            out.append(mq.empty())
    return out


def brute_play(ops):
    q, out = deque(), []
    for op, val in ops:
        if op == "push":
            q.append(val)
        elif op == "pop":
            out.append(q.popleft())
        elif op == "peek":
            out.append(q[0])
        else:
            out.append(not q)
    return out


def test_edges():
    mq = MyQueue()
    assert mq.empty() is True
    mq.push(3)
    assert mq.peek() == 3
    assert mq.peek() == 3
    assert mq.empty() is False
    assert mq.pop() == 3
    assert mq.empty() is True


def test_push_while_out_stack_is_full():
    mq = MyQueue()
    mq.push(1)
    mq.push(2)
    assert mq.pop() == 1
    mq.push(3)
    mq.push(4)
    assert mq.peek() == 2
    assert [mq.pop(), mq.pop(), mq.pop()] == [2, 3, 4]
    assert mq.empty() is True


def test_random_against_brute():
    rng = random.Random(2321)
    for _ in range(300):
        ops, size = [], 0
        for _ in range(rng.randint(1, 24)):
            pick = rng.random()
            if pick < 0.15:
                ops.append(("empty", None))
            elif size == 0 or pick < 0.55:
                ops.append(("push", rng.randint(0, 50)))
                size += 1
            elif pick < 0.8:
                ops.append(("pop", None))
                size -= 1
            else:
                ops.append(("peek", None))
        assert play(ops) == brute_play(ops)
