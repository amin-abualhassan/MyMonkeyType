# ---
# id: bp.tree-from-level-order
# title: Build a binary tree from a level-order list, and back
# kind: boilerplate
# topics: [binary-tree, serialization]
# patterns: [bfs, level-order]
# structures: [binary-tree, deque]
# difficulty: medium
# sources: [core]
# tags: [leetcode, test-helper]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Write build_tree(values) that turns a LeetCode-style level-order list with
#   None for missing children into a tree of TreeNode, and tree_to_list(root) that
#   turns a tree back into that list with trailing Nones dropped.
# notes: Walk the list with a queue of parents; each parent takes the next two
#   values as left and right, and a None slot creates no node (and no children).
# related: [bp.tree-node]
# ---
from collections import deque


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @type-start
def build_tree(values: list[int | None]) -> TreeNode | None:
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


def tree_to_list(root: TreeNode | None) -> list[int | None]:
    res = []
    q = deque([root])
    while q:
        node = q.popleft()
        if node:
            res.append(node.val)
            q.append(node.left)
            q.append(node.right)
        else:
            res.append(None)
    while res and res[-1] is None:
        res.pop()
    return res


# @type-end


# @tests
def test_round_trip_with_gaps():
    values = [10, 5, 12, None, None, 11, 14]
    root = build_tree(values)
    assert root.left.val == 5
    assert root.left.left is None
    assert root.right.left.val == 11
    assert tree_to_list(root) == values


def test_skewed_tree_skips_children_of_none():
    root = build_tree([7, None, 4, 2])
    assert root.left is None
    assert root.right.left.val == 2
    assert tree_to_list(root) == [7, None, 4, 2]


def test_empty_single_and_trailing_nones():
    assert build_tree([]) is None
    assert build_tree([None]) is None
    assert tree_to_list(None) == []
    assert tree_to_list(build_tree([5])) == [5]
    assert tree_to_list(build_tree([1, 2, None, None, None])) == [1, 2]
    assert tree_to_list(build_tree([0, -1, 0])) == [0, -1, 0]
