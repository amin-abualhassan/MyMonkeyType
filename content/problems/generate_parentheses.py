# ---
# id: lc.generate-parentheses
# title: Generate Parentheses
# kind: problem
# topics: [backtracking, recursion, string]
# patterns: [backtracking]
# structures: [string, list]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 22, slug: generate-parentheses}
# related: [lc.valid-parentheses]
# complexity: {time: "O(4^n / sqrt(n))", space: "O(n) besides the output"}
# prompt: For a count n, list every string made of n opening and n closing round
#   brackets in which the brackets are correctly balanced.
# notes: Build left to right: an opener may be added while fewer than n are used, a
#   closer only while fewer closers than openers are placed. Every finished string
#   is then valid, so nothing needs filtering.
# ---
import random
from itertools import product
from typing import List


# @prefill-start
class Solution:
    def generateParenthesis(self, n: int) -> List[str]:
        # @prefill-end
        # @type-start
        res = []
        path = []

        def backtrack(opened: int, closed: int) -> None:
            if len(path) == 2 * n:
                res.append("".join(path))
                return
            if opened < n:  # @blank
                path.append("(")
                backtrack(opened + 1, closed)
                path.pop()
            if closed < opened:  # @blank
                path.append(")")
                backtrack(opened, closed + 1)
                path.pop()

        backtrack(0, 0)
        return res


# @type-end


# @tests
def balanced(s):
    depth = 0
    for ch in s:
        depth += 1 if ch == "(" else -1
        if depth < 0:
            return False
    return depth == 0


def brute_generate(n):
    candidates = ("".join(chars) for chars in product("()", repeat=2 * n))
    return sorted(c for c in candidates if balanced(c))


def test_small():
    s = Solution()
    assert s.generateParenthesis(1) == ["()"]
    assert sorted(s.generateParenthesis(2)) == ["(())", "()()"]


def test_counts_are_catalan():
    s = Solution()
    assert len(s.generateParenthesis(4)) == 14
    assert "(()(()))" in s.generateParenthesis(4)
    assert "())(()()" not in s.generateParenthesis(4)
    res = s.generateParenthesis(6)
    assert len(res) == 132
    assert len(set(res)) == 132
    assert all(balanced(p) and len(p) == 12 for p in res)


def test_random_against_brute():
    s = Solution()
    rng = random.Random(22)
    for _ in range(200):
        n = rng.randint(1, 5)
        assert sorted(s.generateParenthesis(n)) == brute_generate(n)
