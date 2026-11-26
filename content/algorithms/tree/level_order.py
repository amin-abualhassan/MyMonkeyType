# ---
# id: algo.tree.level-order
# title: Level-order traversal (BFS by level)
# kind: algorithm
# topics: [tree, binary-tree, queue]
# patterns: [level-order, bfs]
# structures: [binary-tree, deque]
# difficulty: easy
# sources: [core]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Return the values of a binary tree level by level, top to bottom, each
#   level left to right, as a list of lists.
# notes: Freeze the level size with for _ in range(len(q)) before popping; the
#   children appended during the loop belong to the next level.
# related: [algo.tree.iterative-traversals.inorder, algo.graph.bfs]
# ---
from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @type-start
def level_order(root: TreeNode | None) -> list[list[int]]:
    if not root:
        return []
    res = []
    q = deque([root])
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        res.append(level)
    return res


# @type-end


# @tests
def build(values):
    """Build a tree from a level-order list with None for missing children."""
    if not values:
        return None
    nodes = [None if v is None else TreeNode(v) for v in values]
    kids = iter(nodes[1:])
    for node in nodes:
        if node is None:
            continue
        node.left = next(kids, None)
        node.right = next(kids, None)
    return nodes[0]


def test_levels():
    root = build([1, 2, 3, 4, 5, None, 6, None, None, 7])
    assert level_order(root) == [[1], [2, 3], [4, 5, 6], [7]]


def test_empty_and_single():
    assert level_order(None) == []
    assert level_order(build([9])) == [[9]]


def test_skewed_and_duplicates():
    assert level_order(build([1, None, 2, None, 3])) == [[1], [2], [3]]
    assert level_order(build([1, 1, 1, 1])) == [[1], [1, 1], [1]]
