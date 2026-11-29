# ---
# id: lc.valid-parentheses.resolve-closer-map
# title: "Valid Parentheses (re-solve: a stack and a closer-to-opener dict)"
# kind: problem
# topics: [string, stack]
# structures: [stack, hashmap]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 20, slug: valid-parentheses}
# complexity: {time: "O(n)", space: "O(n)"}
# variant_of: lc.valid-parentheses
# drill_type: resolve
# recall: true
# requires: [Dict, pop]
# prompt: Re-solve Valid Parentheses from a blank editor, in this style - a stack of
#   openers and a dict that maps each closer to its opener. Push openers; on a closer
#   the stack must be non-empty with the matching opener on top, which you pop.
# notes: Two traps - a closer on an empty stack, and openers left over at the end, so
#   the last line is `return not stack`, never `return True`.
# ---
import random


# @prefill-start
class Solution:
    def isValid(self, s: str) -> bool:
        # @prefill-end
        # @type-start
        pairs = {")": "(", "]": "[", "}": "{"}
        stack = []
        for ch in s:
            if ch in pairs:
                if not stack or stack[-1] != pairs[ch]:
                    return False
                stack.pop()
            else:
                stack.append(ch)
        return not stack


# @type-end


# @tests
def brute_is_valid(s):
    prev = None
    while prev != s:
        prev = s
        s = s.replace("()", "").replace("[]", "").replace("{}", "")
    return s == ""


def random_text(rng):
    if rng.random() < 0.5:
        return "".join(rng.choice("()[]{}") for _ in range(rng.randint(0, 6)))
    out = ""
    for _ in range(rng.randint(0, 4)):
        opener, closer = rng.choice(["()", "[]", "{}"])
        out = rng.choice([opener + out + closer, out + opener + closer])
    return out


def test_edges():
    s = Solution()
    assert s.isValid("") is True
    assert s.isValid("(") is False
    assert s.isValid(")") is False
    assert s.isValid("[{}]()") is True


def test_wrong_kind_or_order():
    s = Solution()
    assert s.isValid("(]") is False
    assert s.isValid("([)]") is False
    assert s.isValid("{{}") is False
    assert s.isValid("{}}") is False


def test_random_against_brute():
    s = Solution()
    rng = random.Random(201)
    valid = 0
    for _ in range(400):
        text = random_text(rng)
        expected = brute_is_valid(text)
        valid += expected
        assert s.isValid(text) is expected
    assert 100 < valid < 350
