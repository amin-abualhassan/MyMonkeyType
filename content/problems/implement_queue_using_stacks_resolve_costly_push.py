# ---
# id: lc.implement-queue-using-stacks.resolve-costly-push
# title: "Implement Queue using Stacks (re-solve: O(n) push, O(1) pop and peek)"
# kind: problem
# topics: [stack, queue, design]
# patterns: [design]
# structures: [stack, queue]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 232, slug: implement-queue-using-stacks}
# complexity: {time: "O(n) push, O(1) pop, peek and empty", space: "O(n)"}
# variant_of: lc.implement-queue-using-stacks
# drill_type: resolve
# recall: true
# forbids: [If]
# prompt: Re-solve Implement Queue using Stacks from a blank editor, in this style -
#   keep the oldest item on top of self.stack. To push, move everything onto self.tmp,
#   append x, then move it all back; pop, peek and empty just use self.stack.
# notes: Every push moves the whole queue twice, so n pushes cost O(n^2) in total
#   against amortized O(1) for the lazy two-stack version; in exchange pop, peek and
#   empty are one-liners.
# ---
import random
from collections import deque


# @prefill-start
class MyQueue:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.stack = []
        self.tmp = []

    def push(self, x: int) -> None:
        while self.stack:
            self.tmp.append(self.stack.pop())
        self.stack.append(x)
        while self.tmp:
            self.stack.append(self.tmp.pop())

    def pop(self) -> int:
        return self.stack.pop()

    def peek(self) -> int:
        return self.stack[-1]

    def empty(self) -> bool:
        return not self.stack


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
    mq.push(8)
    assert mq.peek() == 8
    assert mq.empty() is False
    assert mq.pop() == 8
    assert mq.empty() is True


def test_oldest_stays_on_top():
    mq = MyQueue()
    for x in [5, 6, 7]:
        mq.push(x)
    assert mq.stack[-1] == 5
    assert mq.tmp == []
    assert mq.pop() == 5
    mq.push(9)
    assert [mq.pop(), mq.pop(), mq.peek()] == [6, 7, 9]


def test_random_against_brute():
    rng = random.Random(2322)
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
