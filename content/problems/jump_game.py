# ---
# id: lc.jump-game
# title: Jump Game
# kind: problem
# topics: [array, greedy]
# patterns: [greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 55, slug: jump-game}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: You stand on index 0 of a list of non-negative integers. From index i you
#   may jump forward by any distance from 1 up to the value stored at i. Decide
#   whether the last index can be reached.
# notes: Keep the farthest index reachable so far. If the loop ever arrives at an
#   index beyond it, that index (and the end) cannot be reached.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def canJump(self, nums: List[int]) -> bool:
        # @prefill-end
        # @type-start
        reach = 0
        for i, jump in enumerate(nums):
            if i > reach:  # @blank
                return False
            reach = max(reach, i + jump)  # @blank
        return True


# @type-end


# @tests
def brute_can_jump(nums):
    ok = [False] * len(nums)
    ok[0] = True
    for i in range(len(nums)):
        if ok[i]:
            for j in range(i + 1, min(len(nums), i + nums[i] + 1)):
                ok[j] = True
    return ok[-1]


def test_can_jump():
    s = Solution()
    assert s.canJump([1, 3, 0, 0, 1])
    assert not s.canJump([2, 1, 0, 4])
    assert s.canJump([4, 0, 0, 0, 0])


def test_edges():
    s = Solution()
    assert s.canJump([0])
    assert s.canJump([5])
    assert not s.canJump([0, 1])
    assert s.canJump([1, 0])
    assert not s.canJump([3, 0, 0, 0, 0])


def test_random_against_brute():
    rng = random.Random(55)
    for _ in range(300):
        nums = [rng.randint(0, 3) for _ in range(rng.randint(1, 9))]
        assert Solution().canJump(nums) == brute_can_jump(nums)
