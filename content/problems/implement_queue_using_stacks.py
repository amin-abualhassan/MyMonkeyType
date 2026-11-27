# ---
# id: lc.implement-queue-using-stacks
# title: Implement Queue using Stacks
# kind: problem
# topics: [stack, queue, design]
# patterns: [design]
# structures: [stack, queue]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 232, slug: implement-queue-using-stacks}
# complexity: {time: "amortized O(1) per operation", space: "O(n)"}
# prompt: Build a first-in-first-out queue with push(x), pop(), peek() and empty(),
#   using only two plain stacks (append to the top, look at the top, remove the top,
#   check size). pop and peek are only called when the queue holds something.
# notes: Push onto an in-stack; serve from an out-stack. Refill the out-stack, which
#   reverses the order, only when it is empty; refilling early would bury older items
#   under newer ones. Each item moves once, so every call is amortized O(1).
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
        if not self.out_stack:  # @blank
            while self.in_stack:
                self.out_stack.append(self.in_stack.pop())  # @blank
        return self.out_stack[-1]

    def empty(self) -> bool:
        return not self.in_stack and not self.out_stack


# @type-end


# @tests
def brute_queue(ops):
    q, out = deque(), []
    for op, val in ops:
        if op == "push":
            q.append(val)
        elif op == "pop":
            out.append(q.popleft())
        elif op == "peek":
            out.append(q[0])
        else:
            out.append(len(q) == 0)
    return out


def run(ops):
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


def test_fifo_order():
    mq = MyQueue()
    assert mq.empty()
    mq.push(4)
    mq.push(7)
    assert mq.peek() == 4
    assert mq.pop() == 4
    mq.push(9)
    assert mq.pop() == 7
    assert mq.peek() == 9
    assert not mq.empty()
    assert mq.pop() == 9
    assert mq.empty()


def test_interleaved_pushes_keep_order():
    mq = MyQueue()
    for x in [1, 2, 3]:
        mq.push(x)
    assert mq.pop() == 1
    mq.push(4)
    mq.push(5)
    assert [mq.pop() for _ in range(4)] == [2, 3, 4, 5]
    assert mq.empty()


def test_random_against_brute():
    rng = random.Random(232)
    for _ in range(300):
        ops, size = [], 0
        for _ in range(rng.randint(1, 20)):
            choice = rng.random()
            if choice < 0.15:
                ops.append(("empty", None))
            elif size == 0 or choice < 0.55:
                ops.append(("push", rng.randint(0, 99)))
                size += 1
            elif choice < 0.8:
                ops.append(("pop", None))
                size -= 1
            else:
                ops.append(("peek", None))
        assert run(ops) == brute_queue(ops)
