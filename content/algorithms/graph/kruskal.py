# ---
# id: algo.graph.kruskal
# title: Kruskal's minimum spanning tree (union-find)
# kind: algorithm
# topics: [graph, mst, union-find, greedy]
# patterns: [greedy, union-find]
# structures: [union-find, edge-list]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(E log E)", space: "O(V)"}
# prompt: Given n nodes 0..n-1 and weighted undirected edges (u, v, w), return the
#   total weight of a minimum spanning tree, or -1 if the graph is not connected.
# notes: Sort edges by weight and take each one whose ends have different roots
#   (find with path compression, as in ds.union-find). Connected means exactly one
#   component is left at the end.
# related: [algo.graph.prim, ds.union-find]
# ---


# @type-start
def kruskal(n: int, edges: list[tuple[int, int, int]]) -> int:
    parent = list(range(n))

    def find(x: int) -> int:
        if parent[x] != x:
            parent[x] = find(parent[x])
        return parent[x]

    res = 0
    components = n
    for u, v, w in sorted(edges, key=lambda e: e[2]):
        ru, rv = find(u), find(v)
        if ru == rv:
            continue
        parent[ru] = rv
        res += w
        components -= 1
    return res if components == 1 else -1


# @type-end


# @tests
def test_mst():
    edges = [(0, 1, 4), (0, 2, 1), (1, 2, 2), (1, 3, 5), (2, 3, 8), (3, 4, 3)]
    assert kruskal(5, edges) == 11
    assert kruskal(3, [(0, 1, 1), (1, 2, 1), (0, 2, 1)]) == 2


def test_single_node_and_disconnected():
    assert kruskal(1, []) == 0
    assert kruskal(4, [(0, 1, 1), (2, 3, 1)]) == -1
    assert kruskal(2, []) == -1


def test_parallel_edges_self_loops_negative():
    edges = [(0, 1, 7), (0, 1, 3), (1, 1, 0), (1, 2, 4)]
    assert kruskal(3, edges) == 7
    assert kruskal(3, [(0, 1, -2), (1, 2, 5), (0, 2, 3)]) == 1


def test_long_chain():
    n = 3000
    edges = [(i, i + 1, 1) for i in range(n - 1)]
    assert kruskal(n, edges) == n - 1
