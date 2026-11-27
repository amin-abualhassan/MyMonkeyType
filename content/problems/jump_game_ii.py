# ---
# id: lc.jump-game-ii
# title: Jump Game II
# kind: problem
# topics: [array, greedy]
# patterns: [greedy]
# structures: [array]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 45, slug: jump-game-ii}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: From index i of a list of non-negative integers you may jump forward by 1
#   up to the value stored at i. The last index can always be reached from index 0;
#   return the smallest number of jumps that gets there.
# notes: BFS by levels without a queue: end is the edge of the range reachable with
#   the jumps counted so far, farthest the edge of the next one. Loop only up to
#   len(nums) - 2, or a jump from the last index gets counted.
# related: [lc.jump-game]
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def jump(self, nums: List[int]) -> int:
        # @prefill-end
        # @type-start
        res = 0
        end = farthest = 0
        for i in range(len(nums) - 1):  # @blank
            farthest = max(farthest, i + nums[i])
            if i == end:
                res += 1
                end = farthest  # @blank
        return res


# @type-end


# @tests
def brute_jump(nums):
    n = len(nums)
    dp = [0] + [float("inf")] * (n - 1)
    for i in range(n):
        for j in range(i + 1, min(n, i + nums[i] + 1)):
            dp[j] = min(dp[j], dp[i] + 1)
    return dp[-1]


def random_reachable(rng):
    while True:
        nums = [rng.randint(0, 3) for _ in range(rng.randint(1, 9))]
        if brute_jump(nums) < float("inf"):
            return nums


def test_jump():
    s = Solution()
    assert s.jump([1, 2, 1, 1, 1]) == 3
    assert s.jump([3, 1, 1, 2, 0]) == 2
    assert s.jump([1, 1, 1, 1]) == 3


def test_edges():
    s = Solution()
    assert s.jump([0]) == 0
    assert s.jump([7]) == 0
    assert s.jump([9, 0, 0, 0]) == 1
    assert s.jump([2, 3, 0, 1, 4, 0, 0]) == 3


def test_random_against_brute():
    rng = random.Random(45)
    for _ in range(300):
        nums = random_reachable(rng)
        assert Solution().jump(nums) == brute_jump(nums)
