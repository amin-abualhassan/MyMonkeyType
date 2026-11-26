# ---
# id: ds.fenwick-tree
# title: Fenwick tree (binary indexed tree)
# kind: data-structure
# topics: [range-query, array, bit]
# patterns: [prefix-sum, bit-manip]
# structures: [fenwick-tree, array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(log n) per operation", space: "O(n)"}
# prompt: n counters starting at 0, indexed 0..n-1. update(i, delta) adds delta at i,
#   query(i) returns the prefix sum of 0..i, range_sum(l, r) the sum of l..r inclusive.
# notes: Shift to 1-based inside. i & -i is the lowest set bit; update climbs with
#   i += i & -i, query descends with i -= i & -i.
# ---


# @prefill-start
class FenwickTree:
    # @prefill-end
    # @type-start
    def __init__(self, n: int) -> None:
        self.tree = [0] * (n + 1)

    def update(self, i: int, delta: int) -> None:
        i += 1
        while i < len(self.tree):
            self.tree[i] += delta
            i += i & -i

    def query(self, i: int) -> int:
        i += 1
        res = 0
        while i > 0:
            res += self.tree[i]
            i -= i & -i
        return res

    def range_sum(self, l: int, r: int) -> int:
        return self.query(r) - self.query(l - 1)


# @type-end


# @tests
import random


def test_prefix_and_range_sums():
    ft = FenwickTree(5)
    for i, v in enumerate([3, 1, 4, 1, 5]):
        ft.update(i, v)
    assert ft.query(0) == 3
    assert ft.query(4) == 14
    assert ft.range_sum(1, 3) == 6
    assert ft.range_sum(2, 2) == 4
    assert ft.query(-1) == 0


def test_negative_deltas_and_single_slot():
    ft = FenwickTree(1)
    ft.update(0, 5)
    ft.update(0, -8)
    assert ft.query(0) == -3
    assert ft.range_sum(0, 0) == -3


def test_matches_brute_force():
    rng = random.Random(3)
    n = 17
    nums = [0] * n
    ft = FenwickTree(n)
    for _ in range(200):
        i = rng.randrange(n)
        d = rng.randint(-5, 5)
        nums[i] += d
        ft.update(i, d)
        l = rng.randrange(n)
        r = rng.randrange(l, n)
        assert ft.range_sum(l, r) == sum(nums[l : r + 1])
