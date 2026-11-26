# ---
# id: ds.binary-heap
# title: Binary min-heap from scratch
# kind: data-structure
# topics: [heap, array]
# structures: [heap, array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(log n) push and pop", space: "O(n)"}
# prompt: A min-heap stored in a plain list without heapq. push(val) adds a value,
#   pop() removes and returns the smallest one.
# notes: Children of i are 2i+1 and 2i+2, the parent is (i-1)//2. push appends and
#   sifts up; pop swaps the root with the last slot, pops it, then sifts the new root
#   down towards its smaller child.
# ---


# @prefill-start
class MinHeap:
    # @prefill-end
    # @type-start
    def __init__(self) -> None:
        self.heap: list[int] = []

    def push(self, val: int) -> None:
        self.heap.append(val)
        self._sift_up(len(self.heap) - 1)

    def pop(self) -> int:
        self.heap[0], self.heap[-1] = self.heap[-1], self.heap[0]
        top = self.heap.pop()
        self._sift_down(0)
        return top

    def _sift_up(self, i: int) -> None:
        while i > 0:
            parent = (i - 1) // 2
            if self.heap[parent] <= self.heap[i]:
                break
            self.heap[parent], self.heap[i] = self.heap[i], self.heap[parent]
            i = parent

    def _sift_down(self, i: int) -> None:
        n = len(self.heap)
        while True:
            smallest = i
            l, r = 2 * i + 1, 2 * i + 2
            if l < n and self.heap[l] < self.heap[smallest]:
                smallest = l
            if r < n and self.heap[r] < self.heap[smallest]:
                smallest = r
            if smallest == i:
                return
            self.heap[i], self.heap[smallest] = self.heap[smallest], self.heap[i]
            i = smallest


# @type-end


# @tests
import random


def is_heap(a):
    return all(a[(i - 1) // 2] <= a[i] for i in range(1, len(a)))


def test_single_element():
    h = MinHeap()
    h.push(4)
    assert h.pop() == 4
    assert h.heap == []


def test_pops_in_sorted_order_with_duplicates():
    h = MinHeap()
    for v in [5, 3, 8, 3, -1, 0, 8]:
        h.push(v)
        assert is_heap(h.heap)
    out = [h.pop() for _ in range(7)]
    assert out == [-1, 0, 3, 3, 5, 8, 8]


def test_interleaved_against_sorted_list():
    rng = random.Random(11)
    h = MinHeap()
    ref = []
    for _ in range(300):
        if ref and rng.random() < 0.4:
            ref.sort()
            assert h.pop() == ref.pop(0)
        else:
            v = rng.randint(-20, 20)
            h.push(v)
            ref.append(v)
        assert is_heap(h.heap)
    assert sorted(h.heap) == sorted(ref)
