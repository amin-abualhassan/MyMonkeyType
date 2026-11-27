# ---
# id: lc.number-of-connected-components-in-an-undirected-graph
# title: Number of Connected Components In An Undirected Graph
# kind: problem
# topics: [graph, union-find, connectivity]
# patterns: [union-find]
# structures: [union-find, edge-list]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 323, slug: number-of-connected-components-in-an-undirected-graph}
# complexity: {time: "O(V + E α(V))", space: "O(V)"}
# prompt: An undirected graph has n nodes labelled 0..n-1 and a list of edges [a, b].
#   Return how many separate connected pieces it falls into; a node with no edges is
#   a piece of its own.
# notes: Start from n pieces and subtract one for every union that joins two different
#   roots. An edge inside an existing piece (a cycle) must not be counted.
# related: [ds.union-find, lc.graph-valid-tree]
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def countComponents(self, n: int, edges: List[List[int]]) -> int:
        # @prefill-end
        # @type-start
        parent = list(range(n))
        rank = [0] * n

        def find(x: int) -> int:
            if parent[x] != x:
                parent[x] = find(parent[x])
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

        res = n
        for a, b in edges:
            if union(a, b):  # @blank
                res -= 1
        return res


# @type-end


# @tests
def brute_components(n, edges):
    reach = [[i == j for j in range(n)] for i in range(n)]
    for a, b in edges:
        reach[a][b] = reach[b][a] = True
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if reach[i][k] and reach[k][j]:
                    reach[i][j] = True
    return sum(1 for i in range(n) if not any(reach[j][i] for j in range(i)))


def test_counts_pieces():
    s = Solution()
    assert s.countComponents(6, [[0, 5], [5, 3], [1, 4]]) == 3
    assert s.countComponents(4, [[3, 2], [1, 0], [2, 1]]) == 1
    assert s.countComponents(5, [[0, 1], [1, 2], [2, 0], [3, 4]]) == 2


def test_edges():
    s = Solution()
    assert s.countComponents(1, []) == 1
    assert s.countComponents(4, []) == 4
    assert s.countComponents(2, [[0, 1], [1, 0]]) == 1


def test_random_against_brute():
    rng = random.Random(323)
    for _ in range(300):
        n = rng.randint(1, 8)
        edges = []
        for _ in range(rng.randint(0, 8)):
            if n > 1:
                edges.append(rng.sample(range(n), 2))
        assert Solution().countComponents(n, edges) == brute_components(n, edges)
