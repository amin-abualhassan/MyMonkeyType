# ---
# id: gotcha.append-path-copy
# title: Append a copy of the path, not the path itself
# kind: gotcha
# topics: [backtracking, copying]
# patterns: [backtracking]
# structures: [list]
# difficulty: easy
# sources: [core]
# tags: [aliasing, snapshot]
# prompt: Write prefixes(nums) that grows a path one number at a time and records the
#   path after every step, so the result for [1, 2] is [[1], [1, 2]].
# notes: res.append(path) stores a reference to the one list you keep changing, so
#   every entry ends up in its final state (often [] once backtracking has popped
#   everything). Append a snapshot, path[:] or list(path).
# related: [pattern.combinatorics.subsets, gotcha.shallow-vs-deep-copy]
# ---


# @type-start
def prefixes(nums: list[int]) -> list[list[int]]:
    res = []
    path = []
    for x in nums:
        path.append(x)
        res.append(path[:])  # @blank
    return res


# @type-end


# @tests
def test_prefixes():
    assert prefixes([1, 2, 3]) == [[1], [1, 2], [1, 2, 3]]
    assert prefixes([]) == []
    assert prefixes([5]) == [[5]]
    res = prefixes([4, 4])
    assert res == [[4], [4, 4]]
    assert res[0] is not res[1]


def test_the_trap_in_a_loop():
    res = []
    path = []
    for x in [1, 2, 3]:
        path.append(x)
        res.append(path)
    assert res == [[1, 2, 3], [1, 2, 3], [1, 2, 3]]
    assert len({id(p) for p in res}) == 1


def test_the_trap_in_backtracking():
    def bad_subsets(nums: list[int]) -> list[list[int]]:
        res = []
        path = []

        def backtrack(start: int) -> None:
            res.append(path)
            for i in range(start, len(nums)):
                path.append(nums[i])
                backtrack(i + 1)
                path.pop()

        backtrack(0)
        return res

    bad = bad_subsets([1, 2, 3])
    assert len(bad) == 8
    assert all(p == [] for p in bad)
    assert len({id(p) for p in bad}) == 1
