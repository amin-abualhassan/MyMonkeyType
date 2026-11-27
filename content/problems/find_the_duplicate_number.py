# ---
# id: lc.find-the-duplicate-number
# title: Find The Duplicate Number
# kind: problem
# topics: [array, cycle]
# patterns: [fast-slow-pointers]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 287, slug: find-the-duplicate-number}
# related: [pattern.fast-slow-pointers, lc.linked-list-cycle]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: A list holds n + 1 integers, each between 1 and n, and exactly one value
#   occurs more than once (maybe many times). Report that value without changing the
#   list and with only constant extra memory.
# notes: Read i -> nums[i] as a linked list; the repeated value is where two arrows
#   meet, i.e. the entrance of a cycle. Floyd: meet inside the loop, then walk one
#   pointer from 0 and one from the meeting point; they meet at the entrance.
# ---
import random
from collections import Counter
from typing import List


# @prefill-start
class Solution:
    def findDuplicate(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        slow = fast = 0
        while True:
            slow = nums[slow]
            fast = nums[nums[fast]]  # @blank
            if slow == fast:
                break
        start = 0
        while start != slow:  # @blank
            start = nums[start]
            slow = nums[slow]
        return slow


# @type-end


# @tests
def find(nums):
    before = nums[:]
    res = Solution().findDuplicate(nums)
    assert nums == before
    return res


def test_finds():
    assert find([3, 1, 4, 2, 3]) == 3
    assert find([2, 5, 1, 4, 3, 5]) == 5
    assert find([4, 1, 3, 4, 2]) == 4


def test_edges():
    assert find([1, 1]) == 1
    assert find([2, 2, 2]) == 2
    assert find([1, 3, 3, 3, 2]) == 3
    assert find([1, 4, 2, 3, 1]) == 1


def brute_duplicate(nums):
    return Counter(nums).most_common(1)[0][0]


def test_random_against_brute():
    rng = random.Random(287)
    for _ in range(300):
        n = rng.randint(1, 9)
        dup = rng.randint(1, n)
        copies = rng.randint(2, n + 1)
        others = rng.sample([v for v in range(1, n + 1) if v != dup], n + 1 - copies)
        nums = [dup] * copies + others
        rng.shuffle(nums)
        assert find(nums) == brute_duplicate(nums)
