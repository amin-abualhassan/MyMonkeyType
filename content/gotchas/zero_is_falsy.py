# ---
# id: gotcha.zero-is-falsy
# title: Test is not None when 0 is a valid value
# kind: gotcha
# topics: [hashing, control-flow]
# patterns: [hashing]
# structures: [hashmap]
# difficulty: easy
# sources: [core]
# tags: [truthiness, none, dict-get, two-sum]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Write two_sum(nums, target) that returns the indices [j, i] (j < i) of two
#   numbers adding up to target, or [] if there are none, looking up each partner's
#   index with seen.get.
# notes: 0, "", [] and None are all falsy, so `if seen.get(k):` skips a partner
#   stored at index 0. Compare with `is not None` (or test `k in seen`) whenever 0 is
#   a real value: indices, counts, bounds.
# related: [gotcha.is-vs-equals]
# ---


# @type-start
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, x in enumerate(nums):
        j = seen.get(target - x)
        if j is not None:  # @blank
            return [j, i]
        seen[x] = i
    return []


# @type-end


# @tests
def test_two_sum():
    assert two_sum([3, 5, 9], 8) == [0, 1]
    assert two_sum([4, 6, 10, 1], 11) == [2, 3]
    assert two_sum([0, 4, 0], 0) == [0, 2]
    assert two_sum([-3, 3], 0) == [0, 1]
    assert two_sum([1, 2], 7) == []
    assert two_sum([], 1) == []


def test_the_trap_it_avoids():
    def bad_two_sum(nums: list[int], target: int) -> list[int]:
        seen = {}
        for i, x in enumerate(nums):
            j = seen.get(target - x)
            if j:
                return [j, i]
            seen[x] = i
        return []

    assert bad_two_sum([3, 5, 9], 8) == []
    assert bad_two_sum([1, 3, 5], 8) == [1, 2]
    assert [v for v in [0, "", [], None, 0.0] if v] == []
    assert [v for v in [0, "", [], None, 0.0] if v is not None] == [0, "", [], 0.0]
