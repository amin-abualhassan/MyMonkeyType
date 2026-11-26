# ---
# id: lc.serialize-and-deserialize-binary-tree
# title: Serialize and Deserialize Binary Tree
# kind: problem
# topics: [binary-tree, tree, design, serialization]
# patterns: [dfs, recursion]
# structures: [binary-tree, string]
# difficulty: hard
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 297, slug: serialize-and-deserialize-binary-tree}
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Write a pair of methods: serialize turns any binary tree of int values into
#   a string, and deserialize rebuilds an identical tree (same shape, same values)
#   from that string. The string format is yours to choose.
# notes: Preorder with a marker for every missing child pins down the shape, so no
#   inorder pass is needed. Rebuild by reading the tokens in the same preorder with
#   one shared iterator: "N" means None, anything else is a node then its subtrees.
# ---
from typing import Optional


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @prefill-start
class Codec:
    # @prefill-end
    # @type-start
    def serialize(self, root: Optional[TreeNode]) -> str:
        res = []

        def dfs(node: Optional[TreeNode]) -> None:
            if not node:
                res.append("N")
                return
            res.append(str(node.val))
            dfs(node.left)
            dfs(node.right)

        dfs(root)
        return ",".join(res)

    def deserialize(self, data: str) -> Optional[TreeNode]:
        vals = iter(data.split(","))

        def dfs() -> Optional[TreeNode]:
            val = next(vals)
            if val == "N":
                return None
            node = TreeNode(int(val))
            node.left = dfs()
            node.right = dfs()
            return node

        return dfs()


# @type-end


# @tests
from collections import deque


def build(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    q = deque([root])
    i = 1
    while q and i < len(values):
        node = q.popleft()
        if values[i] is not None:
            node.left = TreeNode(values[i])
            q.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            q.append(node.right)
        i += 1
    return root


def same(a, b):
    if not a or not b:
        return a is b
    return a.val == b.val and same(a.left, b.left) and same(a.right, b.right)


def round_trip(root):
    codec = Codec()
    data = codec.serialize(root)
    assert isinstance(data, str)
    return codec.deserialize(data)


def test_round_trips():
    for values in [
        [5, 3, 8, None, 4, 7],
        [-12, None, 300, None, None, 1000],
        [1, 1, 1, 1, None, None, 1],
        [0],
    ]:
        root = build(values)
        copy = round_trip(root)
        assert same(root, copy)
        assert copy is not root


def test_empty_and_skewed():
    assert round_trip(None) is None
    chain = TreeNode(1, TreeNode(2, TreeNode(3, TreeNode(4))))
    assert same(round_trip(chain), chain)
    right = TreeNode(9, None, TreeNode(-9, None, TreeNode(99)))
    assert same(round_trip(right), right)


def test_shape_matters():
    left = TreeNode(1, TreeNode(2))
    right = TreeNode(1, None, TreeNode(2))
    codec = Codec()
    assert codec.serialize(left) != codec.serialize(right)
    assert same(codec.deserialize(codec.serialize(right)), right)
