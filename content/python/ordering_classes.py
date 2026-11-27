# ---
# id: py.ordering-classes
# title: Comparable classes with total_ordering and dataclass(order=True)
# kind: idiom
# topics: [sorting, typing]
# difficulty: medium
# sources: [core]
# items:
#   - id: total-ordering
#     title: A comparable class with total_ordering
#     tags: [gotcha]
#     notes: Write __eq__ and __lt__; @total_ordering derives <=, > and >= from them.
#       Defining __eq__ without __hash__ makes the instances unhashable (no set or dict
#       keys).
#   - id: dataclass-order
#     title: dataclass(order=True) with a sort key field
#     topics: [sorting, typing, heap]
#     structures: [heap]
#     blanks: [order=True, field(compare=False)]
#     notes: order=True compares the fields as a tuple in declaration order, so put the
#       sort key first and mark the payload field(compare=False). That also drops it
#       from ==, and keeps heapq from ever comparing payloads.
# ---
import heapq
from dataclasses import dataclass, field
from functools import total_ordering


# @item total-ordering
@total_ordering  # @blank
class Version:
    def __init__(self, text: str) -> None:
        self.parts = tuple(map(int, text.split(".")))

    def __eq__(self, other: "Version") -> bool:
        return self.parts == other.parts

    def __lt__(self, other: "Version") -> bool:
        return self.parts < other.parts


# @item dataclass-order
@dataclass(order=True)
class Job:
    priority: int
    name: str = field(compare=False)


jobs = [Job(3, "deploy"), Job(1, "test"), Job(2, "build")]
heapq.heapify(jobs)
first = heapq.heappop(jobs).name


# @tests
def test_total_ordering():
    assert Version("1.10") > Version("1.9")
    assert Version("1.2") <= Version("1.2") and Version("1.2") >= Version("1.2")
    assert Version("2.0") == Version("2.0") and Version("2.0") != Version("2.1")
    tags = ["1.10", "1.2.3", "1.9", "0.9"]
    assert [v.parts for v in sorted(map(Version, tags))] == [
        (0, 9),
        (1, 2, 3),
        (1, 9),
        (1, 10),
    ]
    assert max(map(Version, tags)).parts == (1, 10)
    assert sorted(tags) == ["0.9", "1.10", "1.2.3", "1.9"]
    try:
        hash(Version("1.0"))
        raised = False
    except TypeError:
        raised = True
    assert raised


def test_dataclass_order():
    assert first == "test"
    assert [heapq.heappop(jobs).name for _ in range(2)] == ["build", "deploy"]
    assert Job(1, "b") < Job(2, "a")
    assert Job(1, "a") == Job(1, "b")
    assert sorted([Job(2, "x"), Job(1, "y")])[0].name == "y"

    @dataclass(order=True)
    class Bare:
        priority: int
        payload: dict

    try:
        Bare(1, {"a": 1}) < Bare(1, {"b": 2})
        raised = False
    except TypeError:
        raised = True
    assert raised
