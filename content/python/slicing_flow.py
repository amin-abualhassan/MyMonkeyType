# ---
# id: py.slicing-flow
# title: Slicing, any and all, walrus and nonlocal
# kind: idiom
# topics: [slicing, control-flow]
# difficulty: easy
# sources: [core]
# items:
#   - id: slicing
#     title: Slicing to reverse, step and copy
#     topics: [slicing, copying]
#     structures: [list, string]
#     notes: s[::-1] reverses and s[::2] takes every other item; slice bounds never raise
#       when out of range. nums[:] is a shallow copy, so copy a grid row by row.
#   - id: any-all-walrus
#     title: any, all, the first match and the walrus operator
#     topics: [control-flow, iteration]
#     difficulty: medium
#     notes: any and all stop at the first deciding item; all([]) is True and any([]) is
#       False. next(gen, None) is the first match or None. `:=` binds inside an
#       expression, so a filter can reuse the value it just computed.
#   - id: nonlocal
#     title: nonlocal in a nested helper
#     topics: [scope, recursion, backtracking]
#     patterns: [backtracking, dfs]
#     difficulty: medium
#     tags: [gotcha]
#     notes: Rebinding an outer variable (res += 1) inside dfs needs nonlocal res, or
#       Python treats res as a new local and raises UnboundLocalError. Mutating an outer
#       list (res.append) needs no declaration.
# ---
nums = [4, -1, 3, -5, 2]
grid = [[1, 2], [3, 4]]
text = "stressed"

# @item slicing
rev = text[::-1]
evens = nums[::2]
last_two = nums[-2:]
clone = nums[:]
grid_copy = [row[:] for row in grid]

# @item any-all-walrus
has_neg = any(x < 0 for x in nums)
all_small = all(abs(x) < 10 for x in nums)
first_neg = next((x for x in nums if x < 0), None)
big_squares = [y for x in nums if (y := x * x) > 4]


# @item nonlocal
def count_subsets(nums: list[int], target: int) -> int:
    res = 0

    def dfs(i: int, total: int) -> None:
        nonlocal res
        if i == len(nums):
            if total == target:
                res += 1
            return
        dfs(i + 1, total + nums[i])
        dfs(i + 1, total)

    dfs(0, 0)
    return res


# @tests
def test_slicing():
    assert rev == "desserts"
    assert evens == [4, 3, 2]
    assert last_two == [-5, 2]
    assert clone == nums and clone is not nums
    grid_copy[0][0] = 99
    assert grid[0][0] == 1
    assert nums[10:] == [] and nums[::-1][0] == 2


def test_any_all_walrus():
    assert has_neg and all_small
    assert first_neg == -1
    assert next((x for x in nums if x > 100), None) is None
    assert big_squares == [16, 9, 25]
    assert all([]) and not any([])


def test_nonlocal():
    assert count_subsets([1, 2, 3], 3) == 2
    assert count_subsets([], 0) == 1
    assert count_subsets([2, 2], 2) == 2
    assert count_subsets([5], 1) == 0
    assert count_subsets([-1, 1], 0) == 2

    def broken() -> int:
        res = 0

        def bump() -> None:
            res += 1

        bump()
        return res

    try:
        broken()
        raised = False
    except UnboundLocalError:
        raised = True
    assert raised
