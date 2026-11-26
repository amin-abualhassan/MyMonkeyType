# ---
# id: ds.segment-tree
# title: Segment tree (point update, range sum)
# kind: data-structure
# topics: [range-query, tree, array]
# structures: [segment-tree, array]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(n) build, O(log n) update and query", space: "O(n)"}
# prompt: Build over a list of ints. update(i, val) sets nums[i] = val; query(l, r)
#   returns the sum of nums[l..r], both ends inclusive.
# notes: Iterative tree in a 2n array: leaves at n..2n-1, node i holds the sum of
#   children 2i and 2i+1. Query a half-open [l, r) bottom-up: take tree[l] when l is a
#   right child (odd), take tree[r-1] when r is odd, then halve both.
# ---


# @prefill-start
class SegmentTree:
    # @prefill-end
    # @type-start
    def __init__(self, nums: list[int]) -> None:
        self.n = len(nums)
        self.tree = [0] * self.n + nums
        for i in range(self.n - 1, 0, -1):
            self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1]

    def update(self, i: int, val: int) -> None:
        i += self.n
        self.tree[i] = val
        while i > 1:
            i //= 2
            self.tree[i] = self.tree[2 * i] + self.tree[2 * i + 1]

    def query(self, l: int, r: int) -> int:
        res = 0
        l += self.n
        r += self.n + 1
        while l < r:
            if l & 1:
                res += self.tree[l]
                l += 1
            if r & 1:
                r -= 1
                res += self.tree[r]
            l //= 2
            r //= 2
        return res


# @type-end


# @tests
import random


def test_query_and_update():
    st = SegmentTree([5, 3, 8, 6, 1])
    assert st.query(0, 4) == 23
    assert st.query(1, 3) == 17
    assert st.query(2, 2) == 8
    st.update(2, -4)
    assert st.query(0, 4) == 11
    assert st.query(2, 3) == 2


def test_single_element():
    st = SegmentTree([7])
    assert st.query(0, 0) == 7
    st.update(0, 0)
    assert st.query(0, 0) == 0


def test_matches_brute_force():
    rng = random.Random(7)
    for n in range(1, 12):
        nums = [rng.randint(-9, 9) for _ in range(n)]
        st = SegmentTree(list(nums))
        for _ in range(30):
            i = rng.randrange(n)
            nums[i] = rng.randint(-9, 9)
            st.update(i, nums[i])
            l = rng.randrange(n)
            r = rng.randrange(l, n)
            assert st.query(l, r) == sum(nums[l : r + 1])
