# ---
# id: bp.tree-node
# title: TreeNode, LeetCode's binary tree node
# kind: boilerplate
# topics: [binary-tree, tree]
# structures: [binary-tree]
# difficulty: easy
# sources: [core]
# tags: [leetcode, node-class]
# prompt: Write LeetCode's binary tree node class with val (default 0) and left and
#   right children (default None).
# notes: Exactly LeetCode's shape - val=0, left=None, right=None as keyword
#   defaults - so a leaf is TreeNode(v) and children can be passed in directly.
# related: [bp.tree-from-level-order]
# ---


# @type-start
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @type-end


# @tests
def test_leaf_defaults():
    leaf = TreeNode(7)
    assert leaf.val == 7
    assert leaf.left is None
    assert leaf.right is None
    assert TreeNode().val == 0


def test_nested_construction():
    root = TreeNode(2, TreeNode(1), TreeNode(3, right=TreeNode(4)))
    assert root.left.val == 1
    assert root.right.left is None
    assert root.right.right.val == 4
