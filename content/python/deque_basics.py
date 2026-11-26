# ---
# id: py.deque
# title: deque essentials
# kind: idiom
# topics: [queue, collections]
# structures: [deque]
# difficulty: easy
# sources: [core]
# items:
#   - id: ends
#     title: Push and pop at both ends
#     complexity: {time: "O(1) per operation", space: "O(n)"}
#     notes: append and popleft make a FIFO queue in O(1) each, where list.pop(0) is
#       O(n). Peek with q[0] and q[-1]; popping an empty deque raises IndexError.
#   - id: rotate-maxlen
#     title: rotate and maxlen
#     notes: rotate(k) moves the last k items to the front (a negative k rotates left).
#       With maxlen, appending to a full deque silently drops the item at the other end.
# ---
from collections import deque

# @item ends
q = deque([1, 2, 3])
q.append(4)
q.appendleft(0)
front = q.popleft()
back = q.pop()
peek = q[0]

# @item rotate-maxlen
ring = deque([1, 2, 3, 4, 5])
ring.rotate(2)
ring.rotate(-1)
recent = deque(maxlen=3)
for x in range(6):
    recent.append(x)


# @tests
def test_ends():
    assert front == 0
    assert back == 4
    assert list(q) == [1, 2, 3]
    assert peek == 1 and q[-1] == 3
    empty = deque()
    try:
        empty.popleft()
        raised = False
    except IndexError:
        raised = True
    assert raised


def test_rotate_maxlen():
    assert list(ring) == [5, 1, 2, 3, 4]
    assert list(recent) == [3, 4, 5]
    assert recent.maxlen == 3
    full = deque([1, 2, 3], maxlen=3)
    full.appendleft(0)
    assert list(full) == [0, 1, 2]
    one = deque([7])
    one.rotate(5)
    assert list(one) == [7]
