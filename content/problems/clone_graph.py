# ---
# id: lc.clone-graph
# title: Clone Graph
# kind: problem
# topics: [graph, hashing, recursion]
# patterns: [dfs]
# structures: [graph, hashmap]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 133, slug: clone-graph}
# complexity: {time: "O(V + E)", space: "O(V)"}
# prompt: Each Node of a connected undirected graph holds a val and a list of
#   neighbors. Starting from one of its nodes (None for an empty graph), build a deep
#   copy: brand-new nodes with the same values and the same connections. Return the
#   copy of the starting node.
# notes: Map every original node to its copy and store the copy before recursing into
#   the neighbours; the map stops cycles and makes a shared neighbour point at one
#   copy.
# related: [bp.graph-node]
# ---
import random
from collections import deque
from typing import Optional


class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


# @prefill-start
class Solution:
    def cloneGraph(self, node: Optional["Node"]) -> Optional["Node"]:
        # @prefill-end
        # @type-start
        old_to_new = {}

        def dfs(node: Node) -> Node:
            if node in old_to_new:
                return old_to_new[node]
            copy = Node(node.val)
            old_to_new[node] = copy  # @blank
            for nei in node.neighbors:
                copy.neighbors.append(dfs(nei))
            return copy

        return dfs(node) if node else None


# @type-end


# @tests
def build_graph(adj):
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, neighbors in enumerate(adj):
        for j in neighbors:
            nodes[i].neighbors.append(nodes[j - 1])
    return nodes[0]


def all_nodes(node):
    if node is None:
        return []
    seen = {node}
    order = []
    q = deque([node])
    while q:
        cur = q.popleft()
        order.append(cur)
        for nei in cur.neighbors:
            if nei not in seen:
                seen.add(nei)
                q.append(nei)
    return order


def to_adj(node):
    nodes = sorted(all_nodes(node), key=lambda x: x.val)
    return [[nei.val for nei in x.neighbors] for x in nodes]


def brute_clone(node):
    if node is None:
        return None
    nodes = all_nodes(node)
    copies = {old: Node(old.val) for old in nodes}
    for old in nodes:
        copies[old].neighbors = [copies[nei] for nei in old.neighbors]
    return copies[node]


def test_empty_and_single():
    s = Solution()
    assert s.cloneGraph(None) is None
    lone = Node(1)
    copy = s.cloneGraph(lone)
    assert copy is not lone
    assert copy.val == 1
    assert copy.neighbors == []


def test_cycle_is_copied_not_shared():
    adj = [[2, 4], [1, 3], [2, 4], [1, 3]]
    node = build_graph(adj)
    copy = Solution().cloneGraph(node)
    assert to_adj(copy) == adj
    assert set(all_nodes(copy)).isdisjoint(all_nodes(node))
    assert copy.neighbors[0].neighbors[0] is copy
    assert to_adj(node) == adj


def test_shared_neighbour_gets_one_copy():
    adj = [[2, 3], [1, 3], [1, 2]]
    copy = Solution().cloneGraph(build_graph(adj))
    two, three = copy.neighbors
    assert two.neighbors[1] is three
    assert three.neighbors[0] is copy
    assert len(all_nodes(copy)) == 3


def random_adj(rng, n):
    edges = set()
    for v in range(2, n + 1):
        edges.add((rng.randint(1, v - 1), v))
    for _ in range(rng.randint(0, n)):
        if n > 1:
            u, v = sorted(rng.sample(range(1, n + 1), 2))
            edges.add((u, v))
    adj = [[] for _ in range(n)]
    for u, v in sorted(edges):
        adj[u - 1].append(v)
        adj[v - 1].append(u)
    for neighbors in adj:
        rng.shuffle(neighbors)
    return adj


def test_random_against_brute():
    rng = random.Random(133)
    for _ in range(300):
        adj = random_adj(rng, rng.randint(1, 8))
        node = build_graph(adj)
        start = rng.choice(all_nodes(node))
        copy = Solution().cloneGraph(start)
        assert copy.val == start.val
        assert to_adj(copy) == to_adj(brute_clone(start)) == adj
        assert set(all_nodes(copy)).isdisjoint(all_nodes(node))
