# ---
# id: ds.union-find
# title: Union-find (path compression + union by rank)
# kind: data-structure
# topics: [union-find, graph]
# patterns: [union-find]
# structures: [union-find, array]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(α(n)) amortised per operation", space: "O(n)"}
# prompt: Disjoint sets over 0..n-1. find(x) returns the representative of x's set;
#   union(a, b) merges two sets and returns False if they were already one set.
# notes: find re-points every node on the path straight at the root; union hangs the
#   shorter tree under the taller one and only bumps the rank on a tie.
# ---


# @prefill-start
class UnionFind:
    # @prefill-end
    # @type-start
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x: int) -> int:
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, a: int, b: int) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1
        return True


# @type-end


# @tests
def test_union_reports_merges():
    uf = UnionFind(5)
    assert uf.union(0, 1) is True
    assert uf.union(1, 2) is True
    assert uf.union(0, 2) is False
    assert uf.find(0) == uf.find(2)
    assert uf.find(3) != uf.find(0)
    assert uf.union(4, 4) is False


def test_single_element_and_components():
    assert UnionFind(1).find(0) == 0
    uf = UnionFind(6)
    for a, b in [(0, 1), (2, 3), (3, 4)]:
        uf.union(a, b)
    assert len({uf.find(x) for x in range(6)}) == 3


def test_union_by_rank_keeps_the_taller_root():
    uf = UnionFind(5)
    uf.union(0, 1)
    big = uf.find(0)
    assert uf.union(2, 0) is True
    assert uf.find(2) == big
    assert uf.rank[big] == 1
    uf.union(3, 4)
    uf.union(4, big)
    assert uf.rank[uf.find(0)] == 2


def test_rank_and_path_compression():
    uf = UnionFind(4)
    uf.union(0, 1)
    uf.union(2, 3)
    uf.union(1, 3)
    root = uf.find(3)
    assert uf.rank[root] == 2
    assert all(uf.parent[x] == root for x in range(4))
