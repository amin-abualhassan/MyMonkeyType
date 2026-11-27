# ---
# id: lc.climbing-stairs
# title: Climbing Stairs
# kind: problem
# topics: [dp, math]
# patterns: [dp-1d]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 70, slug: climbing-stairs}
# related: [lc.min-cost-climbing-stairs]
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: A staircase has n steps and every move climbs either one or two of them.
#   Count the different move sequences that finish exactly on the top step.
# notes: The last move left from step n - 1 or step n - 2, so ways(n) = ways(n - 1) +
#   ways(n - 2), the Fibonacci recurrence. Two rolling variables replace the table.
# ---
import random


# @prefill-start
class Solution:
    def climbStairs(self, n: int) -> int:
        # @prefill-end
        # @type-start
        prev, cur = 1, 1
        for _ in range(n - 1):
            prev, cur = cur, prev + cur  # @blank
        return cur


# @type-end


# @tests
def brute_climb(n):
    if n < 0:
        return 0
    if n == 0:
        return 1
    return brute_climb(n - 1) + brute_climb(n - 2)


def test_small():
    s = Solution()
    assert s.climbStairs(1) == 1
    assert s.climbStairs(4) == 5
    assert s.climbStairs(5) == 8
    assert s.climbStairs(6) == 13


def test_large():
    s = Solution()
    assert s.climbStairs(30) == 1346269
    assert s.climbStairs(45) == 1836311903


def test_random_against_brute():
    s = Solution()
    rng = random.Random(70)
    for _ in range(200):
        n = rng.randint(1, 16)
        assert s.climbStairs(n) == brute_climb(n)
