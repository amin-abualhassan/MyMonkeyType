# ---
# id: lc.climbing-stairs.resolve-cache-recursion
# title: "Climbing Stairs (re-solve: @cache recursion)"
# kind: problem
# topics: [dp, recursion]
# patterns: [memoization, recursion]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 70, slug: climbing-stairs}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.climbing-stairs
# drill_type: resolve
# recall: true
# requires: [cache]
# prompt: Re-solve Climbing Stairs from a blank editor, in this style - a recursive
#   dfs(i) memoised with @cache that counts the ways to climb i steps.
# notes: Top-down: dfs(i) = dfs(i - 1) + dfs(i - 2) with base case i <= 1. @cache turns
#   the exponential recursion into O(n), but the call stack is n deep.
# ---
import random
from functools import cache


# @prefill-start
class Solution:
    def climbStairs(self, n: int) -> int:
        # @prefill-end
        # @type-start
        @cache
        def dfs(i: int) -> int:
            if i <= 1:
                return 1
            return dfs(i - 1) + dfs(i - 2)  # @blank

        return dfs(n)


# @type-end


# @tests
def brute_climb(n):
    count = 0
    stack = [0]
    while stack:
        step = stack.pop()
        if step == n:
            count += 1
        elif step < n:
            stack.append(step + 1)
            stack.append(step + 2)
    return count


def test_first_steps():
    s = Solution()
    assert s.climbStairs(1) == 1
    assert s.climbStairs(2) == 2
    assert s.climbStairs(4) == 5


def test_large_needs_the_cache():
    s = Solution()
    assert s.climbStairs(40) == 165580141
    assert s.climbStairs(45) == 1836311903


def test_random_against_brute():
    rng = random.Random(703)
    for _ in range(200):
        n = rng.randint(1, 14)
        assert Solution().climbStairs(n) == brute_climb(n)
