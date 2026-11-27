# ---
# id: lc.valid-parenthesis-string
# title: Valid Parenthesis String
# kind: problem
# topics: [string, greedy]
# patterns: [greedy]
# structures: [string]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 678, slug: valid-parenthesis-string}
# complexity: {time: "O(n)", space: "O(1)"}
# prompt: s is made of '(', ')' and '*'. Every '*' may stand for '(', for ')', or for
#   nothing at all. Decide whether some choice for the stars turns s into a balanced
#   parentheses string.
# notes: Track the range of possible open counts, [min_open, max_open]. Fail when
#   max_open drops below 0, never let min_open go below 0, and accept when min_open
#   is 0 at the end.
# ---
import random
from itertools import product


# @prefill-start
class Solution:
    def checkValidString(self, s: str) -> bool:
        # @prefill-end
        # @type-start
        min_open = max_open = 0
        for ch in s:
            if ch == "(":
                min_open += 1
                max_open += 1
            elif ch == ")":
                min_open -= 1
                max_open -= 1
            else:
                min_open -= 1
                max_open += 1
            if max_open < 0:  # @blank
                return False
            min_open = max(min_open, 0)  # @blank
        return min_open == 0


# @type-end


# @tests
def balanced(s):
    depth = 0
    for ch in s:
        depth += 1 if ch == "(" else -1
        if depth < 0:
            return False
    return depth == 0


def brute_check(s):
    stars = s.count("*")
    for choice in product(["(", ")", ""], repeat=stars):
        it = iter(choice)
        if balanced("".join(next(it) if ch == "*" else ch for ch in s)):
            return True
    return False


def test_check_valid_string():
    s = Solution()
    assert s.checkValidString("(*))")
    assert s.checkValidString("((*)")
    assert not s.checkValidString("(()")
    assert not s.checkValidString("*)(")
    assert s.checkValidString("*)(*")


def test_edges():
    s = Solution()
    assert s.checkValidString("")
    assert s.checkValidString("*")
    assert not s.checkValidString(")*")
    assert not s.checkValidString("(")
    assert s.checkValidString("(*(*")
    assert not s.checkValidString("**(")


def test_random_against_brute():
    rng = random.Random(678)
    for _ in range(400):
        s = "".join(rng.choice("()*") for _ in range(rng.randint(0, 8)))
        assert Solution().checkValidString(s) == brute_check(s)
