# ---
# id: pattern.two-pointers-same-direction
# title: Two pointers, same direction (dedupe a sorted list in place)
# kind: pattern
# topics: [array]
# patterns: [two-pointers, in-place]
# structures: [array]
# difficulty: easy
# sources: [core]
# tags: [read-write-pointers]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: nums is sorted. Move its distinct values, in order, to the front of the
#   list in place and return how many there are.
# notes: l is the write pointer (end of the kept prefix), r the read pointer that
#   scans ahead. Copy nums[r] to nums[l] only when it should be kept. The same shape
#   filters or partitions in place; compare with nums[l - 2] to keep at most two.
# related: [pattern.two-pointers-opposite]
# ---
import random


# @type-start
def dedupe_sorted(nums: list[int]) -> int:
    if not nums:
        return 0
    l = 1
    for r in range(1, len(nums)):
        if nums[r] != nums[l - 1]:
            nums[l] = nums[r]
            l += 1
    return l


# @type-end


# @tests
def test_dedupe_sorted():
    nums = [1, 1, 2, 3, 3, 3, 4]
    assert dedupe_sorted(nums) == 4
    assert nums[:4] == [1, 2, 3, 4]
    nums = [-2, -2, 0, 5]
    assert dedupe_sorted(nums) == 3
    assert nums[:3] == [-2, 0, 5]


def test_edges():
    assert dedupe_sorted([]) == 0
    nums = [7]
    assert dedupe_sorted(nums) == 1 and nums == [7]
    nums = [5, 5, 5]
    assert dedupe_sorted(nums) == 1 and nums[0] == 5
    nums = [1, 2, 3]
    assert dedupe_sorted(nums) == 3 and nums == [1, 2, 3]


def test_matches_set():
    rng = random.Random(5)
    for _ in range(200):
        nums = sorted(rng.randint(0, 6) for _ in range(rng.randint(0, 12)))
        expected = sorted(set(nums))
        n = dedupe_sorted(nums)
        assert nums[:n] == expected
