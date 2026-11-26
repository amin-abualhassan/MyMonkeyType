# ---
# id: gotcha.max-heap-negation
# title: Max-heap via negation without the pitfalls
# kind: gotcha
# topics: [heap]
# patterns: [top-k]
# structures: [heap, tuple, hashmap]
# difficulty: easy
# sources: [core]
# tags: [max-heap, negation]
# complexity: {time: "O(n + k log n)", space: "O(n)"}
# prompt: Write top_counts(count, k) that returns the k (word, freq) pairs with the
#   highest freq, highest first, ties in alphabetical order, using heapq.
# notes: heapq is min-only. Negate only the priority, (-freq, word), since -(freq,
#   word) is a TypeError, and negate back on every pop or peek (-heap[0][0]).
# related: [py.heapq]
# ---
import heapq


# @type-start
def top_counts(count: dict[str, int], k: int) -> list[tuple[str, int]]:
    heap = [(-freq, word) for word, freq in count.items()]
    heapq.heapify(heap)
    res = []
    for _ in range(min(k, len(heap))):
        neg_freq, word = heapq.heappop(heap)
        res.append((word, -neg_freq))
    return res


# @type-end


# @tests
def test_highest_first_with_real_counts():
    count = {"red": 2, "blue": 5, "green": 3}
    assert top_counts(count, 2) == [("blue", 5), ("green", 3)]
    assert top_counts(count, 9) == [("blue", 5), ("green", 3), ("red", 2)]
    assert top_counts({}, 3) == []


def test_ties_break_alphabetically():
    count = {"b": 4, "a": 4, "c": 1}
    assert top_counts(count, 2) == [("a", 4), ("b", 4)]


def test_the_traps_it_avoids():
    raised = False
    try:
        -(4, "a")
    except TypeError:
        raised = True
    assert raised
    heap = [-x for x in [3, 9, 4]]
    heapq.heapify(heap)
    assert heap[0] == -9
    assert -heap[0] == 9
    plain = [3, 9, 4]
    heapq.heapify(plain)
    assert heapq.heappop(plain) == 3
