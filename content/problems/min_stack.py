# ---
# id: lc.min-stack
# title: Min Stack
# kind: problem
# topics: [stack, design]
# patterns: [design]
# structures: [stack]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 155, slug: min-stack}
# related: [ds.min-stack]
# complexity: {time: "O(1) per operation", space: "O(n)"}
# prompt: Build a stack class with push(val), pop(), top() and getMin(), where
#   getMin() reports the smallest value currently on the stack. Every call must
#   run in constant time; pop, top and getMin are only called on a non-empty stack.
# notes: Keep a second stack in lockstep that stores the minimum at each depth;
#   popping both together brings the previous minimum back for free.
# ---
import random


# @prefill-start
class MinStack:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.stack = []
        self.mins = []

    def push(self, val: int) -> None:
        self.stack.append(val)
        self.mins.append(min(val, self.mins[-1]) if self.mins else val)  # @blank

    def pop(self) -> None:
        self.stack.pop()
        self.mins.pop()

    def top(self) -> int:
        return self.stack[-1]

    def getMin(self) -> int:
        return self.mins[-1]


# @type-end


# @tests
def brute_min_stack(ops):
    items, out = [], []
    for op, val in ops:
        if op == "push":
            items.append(val)
        elif op == "pop":
            items.pop()
        elif op == "top":
            out.append(items[-1])
        else:
            out.append(min(items))
    return out


def run(ops):
    st = MinStack()
    out = []
    for op, val in ops:
        if op == "push":
            st.push(val)
        elif op == "pop":
            st.pop()
        elif op == "top":
            out.append(st.top())
        else:
            out.append(st.getMin())
    return out


def test_min_follows_pushes_and_pops():
    st = MinStack()
    st.push(4)
    st.push(-2)
    st.push(9)
    assert st.getMin() == -2
    assert st.top() == 9
    st.pop()
    st.pop()
    assert st.getMin() == 4
    assert st.top() == 4


def test_duplicate_minimum():
    st = MinStack()
    for v in [3, 1, 1, 5]:
        st.push(v)
    st.pop()
    st.pop()
    assert st.getMin() == 1
    st.pop()
    assert st.getMin() == 3


def test_decreasing_then_drain():
    st = MinStack()
    for v in [5, 4, 3, 2, 1]:
        st.push(v)
    seen = []
    for _ in range(5):
        seen.append(st.getMin())
        st.pop()
    assert seen == [1, 2, 3, 4, 5]


def test_random_against_brute():
    rng = random.Random(155)
    for _ in range(300):
        ops, size = [], 0
        for _ in range(rng.randint(1, 20)):
            choice = rng.random()
            if size == 0 or choice < 0.4:
                ops.append(("push", rng.randint(-5, 5)))
                size += 1
            elif choice < 0.6:
                ops.append(("pop", None))
                size -= 1
            elif choice < 0.8:
                ops.append(("top", None))
            else:
                ops.append(("getMin", None))
        assert run(ops) == brute_min_stack(ops)
