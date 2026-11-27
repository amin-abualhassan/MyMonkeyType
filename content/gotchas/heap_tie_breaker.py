# ---
# id: gotcha.heap-tie-breaker
# title: Put a tie-breaker before heap items that can't be compared
# kind: gotcha
# topics: [heap]
# structures: [heap, tuple]
# difficulty: easy
# sources: [core]
# tags: [tie-breaker, typeerror, merge-k]
# complexity: {time: "O(n log n)", space: "O(n)"}
# prompt: Write run_order(tasks) that takes (priority, Task) pairs and returns the task
#   names by priority, lowest first, equal priorities in input order, using heapq.
# notes: On equal priorities heapq compares the next tuple field, so (priority, task)
#   raises TypeError as soon as two tasks tie. Put a unique index or counter in
#   between, (priority, i, task), so the payload is never compared.
# related: [py.heapq, lc.merge-k-sorted-lists]
# ---
import heapq


class Task:
    def __init__(self, name: str) -> None:
        self.name = name


# @type-start
def run_order(tasks: list[tuple[int, Task]]) -> list[str]:
    heap = []
    for i, (priority, task) in enumerate(tasks):
        heapq.heappush(heap, (priority, i, task))  # @blank
    res = []
    while heap:
        _, _, task = heapq.heappop(heap)
        res.append(task.name)
    return res


# @type-end


# @tests
def test_priority_then_input_order():
    tasks = [(2, Task("b")), (1, Task("a")), (2, Task("c")), (0, Task("z"))]
    assert run_order(tasks) == ["z", "a", "b", "c"]
    same = [(5, Task("x")), (5, Task("y")), (5, Task("w"))]
    assert run_order(same) == ["x", "y", "w"]
    assert run_order([]) == []
    assert run_order([(3, Task("pos")), (-1, Task("neg"))]) == ["neg", "pos"]


def test_the_trap_it_avoids():
    heap = []
    heapq.heappush(heap, (1, Task("a")))
    heapq.heappush(heap, (2, Task("b")))
    raised = False
    try:
        heapq.heappush(heap, (1, Task("c")))
    except TypeError:
        raised = True
    assert raised
    raised = False
    try:
        sorted([(3, Task("p")), (3, Task("q"))])
    except TypeError:
        raised = True
    assert raised
    assert sorted([(3, 1, Task("p")), (3, 0, Task("q"))])[0][1] == 0
