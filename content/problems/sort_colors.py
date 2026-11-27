# ---
# id: lc.sort-colors
# title: Sort Colors
# kind: problem
# topics: [array, sorting]
# patterns: [two-pointers, in-place]
# structures: [array]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 75, slug: sort-colors}
# tags: [dutch-national-flag]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: A list contains only 0s, 1s and 2s (three colours). Rearrange it in place so
#   that all 0s come first, then the 1s, then the 2s, in a single pass, without a
#   library sort and without counting the colours first.
# notes: Dutch national flag: l is where the next 0 goes, r where the next 2 goes, i
#   scans between them. After swapping a 2 to the back, don't advance i: the value
#   that came in hasn't been looked at yet.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def sortColors(self, nums: List[int]) -> None:
        # @prefill-end
        # @type-start
        l, i, r = 0, 0, len(nums) - 1
        while i <= r:  # @blank
            if nums[i] == 0:
                nums[l], nums[i] = nums[i], nums[l]
                l += 1
                i += 1
            elif nums[i] == 2:
                nums[i], nums[r] = nums[r], nums[i]  # @blank
                r -= 1
            else:
                i += 1


# @type-end


# @tests
def run(nums):
    nums = list(nums)
    assert Solution().sortColors(nums) is None
    return nums


def brute_sort_colors(nums):
    return sorted(nums)


def test_examples():
    assert run([2, 0, 1]) == [0, 1, 2]
    assert run([2, 2, 0, 0]) == [0, 0, 2, 2]
    assert run([2, 1, 0, 2, 0, 1, 2]) == [0, 0, 1, 1, 2, 2, 2]


def test_edges():
    assert run([]) == []
    assert run([1]) == [1]
    assert run([0, 0, 0]) == [0, 0, 0]
    assert run([2, 0]) == [0, 2]
    assert run([1, 2, 0]) == [0, 1, 2]


def test_random_against_brute():
    rng = random.Random(75)
    for _ in range(400):
        nums = [rng.randint(0, 2) for _ in range(rng.randint(0, 10))]
        assert run(nums) == brute_sort_colors(nums)
