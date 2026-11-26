# ---
# id: bp.graph-node
# title: Graph Node with neighbors, built from an adjacency list
# kind: boilerplate
# topics: [graph]
# structures: [graph, adjacency-list]
# difficulty: easy
# sources: [core]
# tags: [leetcode, node-class, test-helper, clone-graph]
# complexity: {time: "O(V + E)", space: "O(V)"}
# prompt: Write the Node class used by graph-cloning problems (val and a neighbors
#   list) and build_graph(adj), where adj[i] lists the 1-based neighbours of node
#   i + 1; return node 1, or None for an empty graph.
# notes: Create every node first, then wire the neighbours by index, so cycles need
#   no special care. neighbors defaults to None, never [], to avoid a shared list.
# related: [gotcha.mutable-default-argument]
# ---


# @type-start
class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []


def build_graph(adj: list[list[int]]) -> Node | None:
    if not adj:
        return None
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, neighbors in enumerate(adj):
        for j in neighbors:
            nodes[i].neighbors.append(nodes[j - 1])
    return nodes[0]


# @type-end


# @tests
def to_adj(node: Node | None) -> list[list[int]]:
    if node is None:
        return []
    seen = {node.val: node}
    stack = [node]
    while stack:
        cur = stack.pop()
        for nei in cur.neighbors:
            if nei.val not in seen:
                seen[nei.val] = nei
                stack.append(nei)
    return [[nei.val for nei in seen[v].neighbors] for v in range(1, len(seen) + 1)]


def test_square_cycle_round_trip():
    adj = [[2, 4], [1, 3], [2, 4], [1, 3]]
    node = build_graph(adj)
    assert node.val == 1
    assert node.neighbors[0].neighbors[0] is node
    assert to_adj(node) == adj


def test_empty_and_single():
    assert build_graph([]) is None
    lone = build_graph([[]])
    assert lone.val == 1
    assert lone.neighbors == []


def test_defaults_are_not_shared():
    a = Node(1)
    b = Node(2)
    a.neighbors.append(b)
    assert b.neighbors == []
    assert Node().val == 0
