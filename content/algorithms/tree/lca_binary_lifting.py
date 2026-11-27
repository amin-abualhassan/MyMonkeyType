# ---
# id: algo.tree.lca-binary-lifting
# title: Lowest common ancestor (binary lifting)
# kind: algorithm
# topics: [tree, graph]
# patterns: [binary-lifting, dfs, bit-manip]
# structures: [adjacency-list, matrix]
# difficulty: hard
# sources: [core]
# complexity: {time: "O(n log n) build, O(log n) per query", space: "O(n log n)"}
# prompt: Build from a tree with n nodes 0..n-1, undirected edges and a root. lca(u,
#   v) returns the deepest node that is an ancestor of both u and v (a node counts
#   as its own ancestor).
# notes: up[k][v] is the 2^k-th ancestor of v (the root maps to itself), and
#   up[k][v] = up[k - 1][up[k - 1][v]]. Lift the deeper node by the depth difference
#   bit by bit; then lift both from the largest jump down while their ancestors
#   differ. The answer is the parent of where they stop.
# related: [ds.sparse-table, algo.tree.level-order]
# ---
import random
from collections import defaultdict


# @prefill-start
class LCA:
    # @prefill-end
    # @type-start
    def __init__(self, n: int, edges: list[tuple[int, int]], root: int = 0) -> None:
        self.log = n.bit_length()
        adj = defaultdict(list)
        for u, v in edges:
            adj[u].append(v)
            adj[v].append(u)
        self.depth = [0] * n
        self.up = [[root] * n for _ in range(self.log)]
        seen = {root}
        stack = [root]
        while stack:
            u = stack.pop()
            for v in adj[u]:
                if v not in seen:
                    seen.add(v)
                    self.depth[v] = self.depth[u] + 1
                    self.up[0][v] = u
                    stack.append(v)
        for k in range(1, self.log):
            for v in range(n):
                self.up[k][v] = self.up[k - 1][self.up[k - 1][v]]  # @blank

    def lca(self, u: int, v: int) -> int:
        if self.depth[u] < self.depth[v]:
            u, v = v, u
        diff = self.depth[u] - self.depth[v]
        for k in range(self.log):
            if diff >> k & 1:
                u = self.up[k][u]
        if u == v:
            return u
        for k in range(self.log - 1, -1, -1):
            if self.up[k][u] != self.up[k][v]:  # @blank
                u, v = self.up[k][u], self.up[k][v]
        return self.up[0][u]


# @type-end


# @tests
def random_tree(rng, n):
    labels = list(range(n))
    rng.shuffle(labels)
    return [(labels[rng.randrange(i)], labels[i]) for i in range(1, n)]


def brute_lca(n, edges, root, u, v):
    adj = defaultdict(list)
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent = {root: None}
    stack = [root]
    while stack:
        x = stack.pop()
        for y in adj[x]:
            if y not in parent:
                parent[y] = x
                stack.append(y)
    ancestors = set()
    while u is not None:
        ancestors.add(u)
        u = parent[u]
    while v not in ancestors:
        v = parent[v]
    return v


def test_small_tree():
    edges = [(0, 1), (0, 2), (1, 3), (1, 4), (4, 5), (2, 6)]
    t = LCA(7, edges)
    assert t.lca(3, 5) == 1
    assert t.lca(5, 6) == 0
    assert t.lca(4, 5) == 4
    assert t.lca(5, 4) == 4
    assert t.lca(6, 6) == 6


def test_single_node_and_other_root():
    assert LCA(1, []).lca(0, 0) == 0
    t = LCA(4, [(0, 1), (1, 2), (2, 3)], root=2)
    assert t.lca(0, 3) == 2
    assert t.lca(0, 1) == 1


def test_long_path():
    n = 50
    t = LCA(n, [(i, i + 1) for i in range(n - 1)])
    assert t.lca(49, 17) == 17
    assert t.lca(0, 49) == 0


def test_matches_brute_force():
    rng = random.Random(110)
    for _ in range(200):
        n = rng.randint(1, 20)
        edges = random_tree(rng, n)
        root = rng.randrange(n)
        t = LCA(n, edges, root)
        for _ in range(5):
            u, v = rng.randrange(n), rng.randrange(n)
            assert t.lca(u, v) == brute_lca(n, edges, root, u, v)
