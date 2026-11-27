# ---
# id: lc.redundant-connection
# title: Redundant Connection
# kind: problem
# topics: [graph, union-find, cycle]
# patterns: [union-find]
# structures: [union-find, edge-list]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 684, slug: redundant-connection}
# complexity: {time: "O(n α(n))", space: "O(n)"}
# prompt: A tree on nodes 1..n received one extra edge, so its n undirected edges now
#   hold exactly one cycle. Return an edge whose removal leaves a tree again; if
#   several edges qualify, return the one that comes last in the list.
# notes: Union the edges in order. The first edge whose two ends already share a root
#   closes the cycle, and because the cycle is unique it is also the latest cycle
#   edge in the list.
# related: [ds.union-find]
# ---
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def findRedundantConnection(self, edges: List[List[int]]) -> List[int]:
        # @prefill-end
        # @type-start
        n = len(edges)
        parent = list(range(n + 1))
        rank = [0] * (n + 1)

        def find(x: int) -> int:
            if parent[x] != x:
                parent[x] = find(parent[x])  # @blank
            return parent[x]

        def union(a: int, b: int) -> bool:
            ra, rb = find(a), find(b)
            if ra == rb:
                return False
            if rank[ra] < rank[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            if rank[ra] == rank[rb]:
                rank[ra] += 1
            return True

        for a, b in edges:
            if not union(a, b):  # @blank
                return [a, b]
        return []


# @type-end


# @tests
def is_tree(n, edges):
    adj = defaultdict(list)
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    seen = {1}
    stack = [1]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return len(edges) == n - 1 and len(seen) == n


def brute_redundant(edges):
    n = len(edges)
    for i in range(n - 1, -1, -1):
        if is_tree(n, edges[:i] + edges[i + 1 :]):
            return edges[i]
    return []


def test_cycle_edge_found():
    s = Solution()
    assert s.findRedundantConnection([[1, 2], [2, 3], [1, 3]]) == [1, 3]
    edges = [[2, 3], [4, 1], [1, 3], [2, 4], [5, 2]]
    assert s.findRedundantConnection(edges) == [2, 4]


def test_last_cycle_edge_wins():
    s = Solution()
    edges = [[3, 4], [1, 2], [2, 3], [4, 1], [4, 5]]
    assert s.findRedundantConnection(edges) == [4, 1]
    edges = [[1, 4], [3, 4], [1, 3], [1, 2], [4, 5]]
    assert s.findRedundantConnection(edges) == [1, 3]
    assert s.findRedundantConnection([[2, 1], [3, 1], [3, 2]]) == [3, 2]


def random_case(rng):
    n = rng.randint(3, 8)
    label = list(range(1, n + 1))
    rng.shuffle(label)
    pairs = {frozenset((label[v], label[rng.randrange(v)])) for v in range(1, n)}
    while True:
        extra = frozenset(rng.sample(label, 2))
        if extra not in pairs:
            break
    edges = sorted(sorted(pair) for pair in pairs | {extra})
    rng.shuffle(edges)
    for edge in edges:
        rng.shuffle(edge)
    return edges


def test_random_against_brute():
    rng = random.Random(684)
    for _ in range(300):
        edges = random_case(rng)
        assert Solution().findRedundantConnection(edges) == brute_redundant(edges)
