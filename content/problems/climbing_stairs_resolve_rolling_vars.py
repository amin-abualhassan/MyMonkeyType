# ---
# id: lc.climbing-stairs.resolve-rolling-vars
# title: "Climbing Stairs (re-solve: two rolling variables)"
# kind: problem
# topics: [dp, math]
# patterns: [dp-1d]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 70, slug: climbing-stairs}
# complexity: {time: "O(n)", space: "O(1)"}
# variant_of: lc.climbing-stairs
# drill_type: resolve
# recall: true
# forbids: [List, FunctionDef]
# prompt: Re-solve Climbing Stairs from a blank editor, in this style - two rolling
#   variables instead of a list, shifted forward once per extra step.
# notes: Each step needs only the two counts before it, so prev, cur = cur, prev + cur
#   in one tuple assignment does it in O(1) space (no temp variable needed).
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
    ways = [1, 1]
    while len(ways) <= n:
        ways.append(ways[-1] + ways[-2])
    return ways[n]


def test_first_steps():
    s = Solution()
    assert s.climbStairs(1) == 1
    assert s.climbStairs(2) == 2
    assert s.climbStairs(3) == 3
    assert s.climbStairs(7) == 21


def test_large():
    s = Solution()
    assert s.climbStairs(35) == 14930352
    assert s.climbStairs(45) == 1836311903


def test_random_against_brute():
    rng = random.Random(702)
    for _ in range(200):
        n = rng.randint(1, 45)
        assert Solution().climbStairs(n) == brute_climb(n)
