# ---
# id: ds.fenwick-range-update
# title: Fenwick tree with range updates
# kind: data-structure
# topics: [range-query, array, bit]
# patterns: [prefix-sum, bit-manip]
# structures: [fenwick-tree, array]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(log n) per operation", space: "O(n)"}
# notes: Store a difference array in the tree, so adding delta to l..r is two point
#   updates (+delta at l, -delta at r + 1) and a prefix sum gives one value. Size the
#   tree n + 2: index r + 1 can be n.
# related: [ds.fenwick-tree, ds.segment-tree]
# items:
#   - id: point-query
#     title: Range add and point query
#     prompt: n values start at 0, indexed 0..n-1. range_add(l, r, delta) adds delta
#       to every value in l..r; point_query(i) returns the current value at i.
#   - id: range-sum
#     title: Range add and range sum (two trees)
#     prompt: n values start at 0, indexed 0..n-1. range_add(l, r, delta) adds delta
#       to every value in l..r; range_sum(l, r) returns the sum of l..r inclusive.
#     notes: With difference array d, the prefix sum up to i is (i + 1) * sum(d[x])
#       minus sum(d[x] * x) over x <= i, so one tree keeps d[x] and the other keeps
#       d[x] * x. Tree index r + 1 can be n, so size both n + 2.
# ---
import random


# @item point-query
class RangeAddFenwick:
    def __init__(self, n: int) -> None:
        self.tree = [0] * (n + 2)

    def _add(self, i: int, delta: int) -> None:
        i += 1
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i

    def range_add(self, l: int, r: int, delta: int) -> None:
        self._add(l, delta)
        self._add(r + 1, -delta)  # @blank

    def point_query(self, i: int) -> int:
        i += 1
        res = 0
        while i > 0:
            res += self.tree[i]
            i -= i & -i
        return res


# @item range-sum
class RangeSumFenwick:
    def __init__(self, n: int) -> None:
        self.b1 = [0] * (n + 2)
        self.b2 = [0] * (n + 2)

    def _add(self, tree: list[int], i: int, delta: int) -> None:
        i += 1
        while i < len(tree):
            tree[i] += delta
            i += i & -i

    def _sum(self, tree: list[int], i: int) -> int:
        i += 1
        res = 0
        while i > 0:
            res += tree[i]
            i -= i & -i
        return res

    def range_add(self, l: int, r: int, delta: int) -> None:
        self._add(self.b1, l, delta)
        self._add(self.b1, r + 1, -delta)
        self._add(self.b2, l, delta * l)  # @blank
        self._add(self.b2, r + 1, -delta * (r + 1))  # @blank

    def prefix_sum(self, i: int) -> int:
        return self._sum(self.b1, i) * (i + 1) - self._sum(self.b2, i)  # @blank

    def range_sum(self, l: int, r: int) -> int:
        return self.prefix_sum(r) - self.prefix_sum(l - 1)


# @tests
def brute_add(values, l, r, delta):
    for i in range(l, r + 1):
        values[i] += delta


def test_point_query():
    ft = RangeAddFenwick(5)
    ft.range_add(1, 3, 4)
    ft.range_add(0, 4, -1)
    ft.range_add(3, 4, 10)
    assert [ft.point_query(i) for i in range(5)] == [-1, 3, 3, 13, 9]


def test_range_sum():
    ft = RangeSumFenwick(5)
    ft.range_add(1, 3, 4)
    ft.range_add(0, 4, -1)
    ft.range_add(3, 4, 10)
    assert ft.range_sum(0, 4) == 27
    assert ft.range_sum(1, 2) == 6
    assert ft.range_sum(4, 4) == 9
    assert ft.prefix_sum(-1) == 0


def test_single_slot_and_full_range():
    ft = RangeAddFenwick(1)
    ft.range_add(0, 0, 7)
    assert ft.point_query(0) == 7
    rs = RangeSumFenwick(1)
    rs.range_add(0, 0, -3)
    assert rs.range_sum(0, 0) == -3


def test_matches_brute_force():
    rng = random.Random(113)
    n = 13
    values = [0] * n
    point = RangeAddFenwick(n)
    ranged = RangeSumFenwick(n)
    for _ in range(300):
        l = rng.randrange(n)
        r = rng.randrange(l, n)
        delta = rng.randint(-6, 6)
        brute_add(values, l, r, delta)
        point.range_add(l, r, delta)
        ranged.range_add(l, r, delta)
        i = rng.randrange(n)
        assert point.point_query(i) == values[i]
        ql = rng.randrange(n)
        qr = rng.randrange(ql, n)
        assert ranged.range_sum(ql, qr) == sum(values[ql : qr + 1])
