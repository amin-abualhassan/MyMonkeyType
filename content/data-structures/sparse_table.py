# ---
# id: ds.sparse-table
# title: Sparse table (static range minimum, O(1) query)
# kind: data-structure
# topics: [range-query, array]
# patterns: [sparse-table]
# structures: [sparse-table, array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n log n) build, O(1) query", space: "O(n log n)"}
# prompt: Build over a list of ints that never changes. query(l, r) returns the
#   minimum of nums[l..r], both ends inclusive, in constant time.
# notes: table[j][i] is the minimum of the 2^j values starting at i, built from two
#   halves of the level below. A query covers [l, r] with two overlapping blocks of
#   size 2^j where j = floor(log2(r - l + 1)); overlap is fine because min is
#   idempotent (it would double count for sums).
# related: [ds.segment-tree, algo.tree.lca-binary-lifting]
# ---
import random


# @prefill-start
class SparseTable:
    # @prefill-end
    # @type-start
    def __init__(self, nums: list[int]) -> None:
        self.table = [list(nums)]
        k = 1
        while 2 * k <= len(nums):
            prev = self.table[-1]
            self.table.append([min(a, b) for a, b in zip(prev, prev[k:])])  # @blank
            k *= 2

    def query(self, l: int, r: int) -> int:
        j = (r - l + 1).bit_length() - 1
        return min(self.table[j][l], self.table[j][r - (1 << j) + 1])  # @blank


# @type-end


# @tests
def brute_min(nums, l, r):
    return min(nums[l : r + 1])


def test_queries():
    st = SparseTable([5, 2, 8, 6, 1, 9, 3])
    assert st.query(0, 6) == 1
    assert st.query(0, 3) == 2
    assert st.query(2, 3) == 6
    assert st.query(5, 6) == 3
    assert st.query(4, 4) == 1


def test_single_element_and_duplicates():
    assert SparseTable([7]).query(0, 0) == 7
    st = SparseTable([4, 4, 4, 4])
    assert st.query(1, 3) == 4
    assert SparseTable([-1, -5]).query(0, 1) == -5


def test_level_sizes():
    st = SparseTable(list(range(8)))
    assert [len(row) for row in st.table] == [8, 7, 5, 1]
    assert [len(row) for row in SparseTable([3, 1, 2]).table] == [3, 2]


def test_matches_brute_force():
    rng = random.Random(112)
    for _ in range(200):
        nums = [rng.randint(-20, 20) for _ in range(rng.randint(1, 25))]
        st = SparseTable(nums)
        for _ in range(10):
            l = rng.randrange(len(nums))
            r = rng.randrange(l, len(nums))
            assert st.query(l, r) == brute_min(nums, l, r)
