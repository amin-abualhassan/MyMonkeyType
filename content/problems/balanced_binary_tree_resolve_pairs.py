# ---
# id: lc.balanced-binary-tree.resolve-pairs
# title: "Balanced Binary Tree (re-solve: dfs returns balanced and height)"
# kind: problem
# topics: [binary-tree, tree, recursion]
# patterns: [dfs, recursion]
# structures: [binary-tree, tuple]
# difficulty: easy
# sources: [neetcode-150, grind-75]
# leetcode: {id: 110, slug: balanced-binary-tree}
# complexity: {time: "O(n)", space: "O(h)"}
# variant_of: lc.balanced-binary-tree
# drill_type: resolve
# recall: true
# requires: [Tuple]
# forbids: [USub]
# prompt: Re-solve Balanced Binary Tree from a blank editor, in this style - a nested
#   dfs that returns a (balanced, height) pair, (True, 0) for None. A node is balanced
#   when both children are and their heights differ by at most 1; return dfs(root)[0].
# notes: No sentinel value to remember, and still one bottom-up pass in O(n). It keeps
#   going after an imbalance is found, where the -1 style stops caring early.
# ---
import random
from typing import Optional, Tuple


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @prefill-start
class Solution:
    def isBalanced(self, root: Optional[TreeNode]) -> bool:
        # @prefill-end
        # @type-start
        def dfs(node: Optional[TreeNode]) -> Tuple[bool, int]:
            if not node:
                return True, 0
            left_ok, left = dfs(node.left)
            right_ok, right = dfs(node.right)
            ok = left_ok and right_ok and abs(left - right) <= 1
            return ok, 1 + max(left, right)

        return dfs(root)[0]


# @type-end


# @tests
def build(values):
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


def brute_height(node):
    if not node:
        return 0
    return 1 + max(brute_height(node.left), brute_height(node.right))


def brute_balanced(node):
    if not node:
        return True
    return (
        abs(brute_height(node.left) - brute_height(node.right)) <= 1
        and brute_balanced(node.left)
        and brute_balanced(node.right)
    )


def test_edges():
    s = Solution()
    assert s.isBalanced(None) is True
    assert s.isBalanced(TreeNode(0)) is True
    assert s.isBalanced(TreeNode(0, TreeNode(1))) is True
    assert s.isBalanced(TreeNode(0, TreeNode(1, TreeNode(2)))) is False


def test_equal_heights_but_unbalanced_children():
    left = TreeNode(2, TreeNode(3, TreeNode(4)))
    right = TreeNode(5, None, TreeNode(6, None, TreeNode(7)))
    assert Solution().isBalanced(TreeNode(1, left, right)) is False
    assert Solution().isBalanced(build([1, 2, 3, None, 4, 5])) is True


def test_random_against_brute():
    rng = random.Random(1102)
    balanced = 0
    for _ in range(300):
        n = rng.randint(0, 13)
        values = [None if rng.random() < 0.25 else rng.randint(0, 9) for _ in range(n)]
        root = build(values)
        expected = brute_balanced(root)
        balanced += expected
        assert Solution().isBalanced(root) is expected
    assert 30 < balanced < 270
