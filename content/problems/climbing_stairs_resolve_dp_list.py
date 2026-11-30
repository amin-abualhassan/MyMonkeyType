# ---
# id: lc.climbing-stairs.resolve-dp-list
# title: "Climbing Stairs (re-solve: dp list)"
# kind: problem
# topics: [dp, math]
# patterns: [dp-1d]
# structures: [array]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 70, slug: climbing-stairs}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.climbing-stairs
# drill_type: resolve
# recall: true
# requires: [List]
# prompt: Re-solve Climbing Stairs from a blank editor, in this style - a dp list of
#   n + 1 entries where dp[i] counts the ways to stand on step i.
# notes: dp[0] = dp[1] = 1 and dp[i] = dp[i - 1] + dp[i - 2]. The table makes the
#   recurrence easy to see but costs O(n) space that two variables avoid.
# ---
import random


# @prefill-start
class Solution:
    def climbStairs(self, n: int) -> int:
        # @prefill-end
        # @type-start
        dp = [0] * (n + 1)
        dp[0], dp[1] = 1, 1
        for i in range(2, n + 1):
            dp[i] = dp[i - 1] + dp[i - 2]  # @blank
        return dp[n]


# @type-end


# @tests
def brute_climb(n):
    if n <= 1:
        return 1
    return brute_climb(n - 1) + brute_climb(n - 2)


def test_first_steps():
    s = Solution()
    assert s.climbStairs(1) == 1
    assert s.climbStairs(2) == 2
    assert s.climbStairs(3) == 3


def test_larger():
    s = Solution()
    assert s.climbStairs(10) == 89
    assert s.climbStairs(20) == 10946
    assert s.climbStairs(45) == 1836311903


def test_random_against_brute():
    rng = random.Random(701)
    for _ in range(200):
        n = rng.randint(1, 15)
        assert Solution().climbStairs(n) == brute_climb(n)
