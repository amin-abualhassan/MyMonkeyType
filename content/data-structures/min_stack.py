# ---
# id: ds.min-stack
# title: Min stack (O(1) min)
# kind: data-structure
# topics: [stack, design]
# structures: [stack]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(1) per operation", space: "O(n)"}
# notes: Store (value, min so far) pairs; popping restores the previous minimum for free.
# ---


# @prefill-start
class MinStack:
    # @prefill-end
    # @type-start
    def __init__(self) -> None:
        self.stack: list[tuple[int, int]] = []

    def push(self, val: int) -> None:
        low = min(val, self.stack[-1][1]) if self.stack else val
        self.stack.append((val, low))

    def pop(self) -> None:
        self.stack.pop()

    def top(self) -> int:
        return self.stack[-1][0]

    def get_min(self) -> int:
        return self.stack[-1][1]


# @type-end


# @tests
def test_min_tracks_pushes_and_pops():
    s = MinStack()
    s.push(5)
    s.push(2)
    s.push(7)
    assert s.get_min() == 2
    assert s.top() == 7
    s.pop()
    s.pop()
    assert s.get_min() == 5


def test_duplicates_and_negatives():
    s = MinStack()
    for v in [0, -3, -3, 4]:
        s.push(v)
    s.pop()
    s.pop()
    assert s.get_min() == -3
    assert s.top() == -3
