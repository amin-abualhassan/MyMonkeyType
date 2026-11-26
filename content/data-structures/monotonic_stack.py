# ---
# id: ds.monotonic-stack
# title: Monotonic stack (next greater element)
# kind: data-structure
# topics: [stack, array]
# patterns: [monotonic-stack]
# structures: [monotonic-stack, stack]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: For each position in a list of ints, return the first value to its right
#   that is strictly greater, or -1 if there is none.
# notes: Keep indices whose next greater value is still unknown; their values only
#   decrease from bottom to top. A bigger x pops and answers all smaller ones at once.
# ---


# @type-start
def next_greater(nums: list[int]) -> list[int]:
    res = [-1] * len(nums)
    stack = []
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] < x:
            res[stack.pop()] = x
        stack.append(i)
    return res


# @type-end


# @tests
def test_next_greater():
    assert next_greater([2, 1, 3, 0, 4]) == [3, 3, 4, 4, -1]
    assert next_greater([4, 6, 5, 7]) == [6, 7, 7, -1]


def test_edges():
    assert next_greater([]) == []
    assert next_greater([9]) == [-1]
    assert next_greater([5, 4, 3]) == [-1, -1, -1]


def test_duplicates_need_strictly_greater():
    assert next_greater([2, 2, 2]) == [-1, -1, -1]
    assert next_greater([3, 1, 1, 3, 4]) == [4, 3, 3, 4, -1]
