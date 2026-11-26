# ---
# id: ds.bst-insert-delete
# title: BST insert and delete
# kind: data-structure
# topics: [bst, binary-tree, recursion]
# patterns: [recursion]
# structures: [bst, binary-tree]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(h) per operation", space: "O(h) recursion"}
# prompt: On a binary search tree of TreeNode(val, left, right), insert(root, val)
#   adds a value and delete(root, key) removes one node holding key; both return the
#   new root.
# notes: Both recurse and reassign the child they went into. A node with two children
#   copies its in-order successor (leftmost of the right subtree), then deletes that
#   value from the right subtree.
# ---


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


# @type-start
def insert(root: TreeNode | None, val: int) -> TreeNode:
    if not root:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root


def delete(root: TreeNode | None, key: int) -> TreeNode | None:
    if not root:
        return None
    if key < root.val:
        root.left = delete(root.left, key)
    elif key > root.val:
        root.right = delete(root.right, key)
    else:
        if not root.left:
            return root.right
        if not root.right:
            return root.left
        succ = root.right
        while succ.left:
            succ = succ.left
        root.val = succ.val
        root.right = delete(root.right, succ.val)
    return root


# @type-end


# @tests
def build(values):
    root = None
    for v in values:
        root = insert(root, v)
    return root


def inorder(root):
    if not root:
        return []
    return inorder(root.left) + [root.val] + inorder(root.right)


def test_insert_keeps_order():
    root = build([5, 3, 8, 1, 4, 9])
    assert inorder(root) == [1, 3, 4, 5, 8, 9]
    assert (root.val, root.left.val, root.right.val) == (5, 3, 8)
    assert inorder(build([2, 2, 1])) == [1, 2, 2]


def test_delete_leaf_and_one_child():
    root = build([5, 3, 8, 1, 4, 9])
    root = delete(root, 1)
    assert inorder(root) == [3, 4, 5, 8, 9]
    root = delete(root, 8)
    assert inorder(root) == [3, 4, 5, 9]
    assert root.right.val == 9


def test_delete_two_children_uses_successor():
    root = build([5, 3, 8, 1, 4, 7, 9, 6])
    root = delete(root, 5)
    assert root.val == 6
    assert inorder(root) == [1, 3, 4, 6, 7, 8, 9]
    root = delete(root, 3)
    assert root.left.val == 4
    assert inorder(root) == [1, 4, 6, 7, 8, 9]


def test_missing_empty_and_last_node():
    root = build([2, 1, 3])
    assert inorder(delete(root, 42)) == [1, 2, 3]
    assert delete(None, 1) is None
    assert delete(TreeNode(7), 7) is None
