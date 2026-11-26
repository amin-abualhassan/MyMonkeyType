# ---
# id: py.heapq
# title: heapq essentials
# kind: idiom
# topics: [heap, collections]
# structures: [heap]
# difficulty: easy
# sources: [core]
# notes: heapq is a min-heap over a plain list; push (priority, tiebreak, item) tuples.
# items:
#   - {id: push-pop, title: Push and pop}
#   - {id: max-heap, title: Max-heap via negation, tags: [gotcha]}
#   - {id: tiebreak, title: Tuple tie-breaker with counter, difficulty: medium}
# ---
import heapq
from itertools import count

# @item push-pop
h = []
heapq.heappush(h, 3)
heapq.heappush(h, 1)
smallest = heapq.heappop(h)

# @item max-heap
mh = []
for x in [5, 1, 8]:
    heapq.heappush(mh, -x)
largest = -heapq.heappop(mh)

# @item tiebreak
tasks = []
order = count()
heapq.heappush(tasks, (2, next(order), "write"))
heapq.heappush(tasks, (1, next(order), "plan"))
heapq.heappush(tasks, (1, next(order), "review"))
priority, _, first = heapq.heappop(tasks)


# @tests
def test_push_pop():
    assert smallest == 1
    assert h == [3]


def test_max_heap():
    assert largest == 8
    assert sorted(-v for v in mh) == [1, 5]


def test_tiebreak():
    assert (priority, first) == (1, "plan")
    assert heapq.heappop(tasks)[2] == "review"
