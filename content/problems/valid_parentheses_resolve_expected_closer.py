# ---
# id: lc.valid-parentheses.resolve-expected-closer
# title: "Valid Parentheses (re-solve: push the expected closer)"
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
# prompt: Re-solve Valid Parentheses from a blank editor, in this style - a dict from
#   each opener to its closer, and a stack of the closers still expected. On an opener
#   push its closer; on a closer the stack must be non-empty and pop exactly that char.
# notes: Pushing the expected closer turns the check into one comparison with the popped
#   value (`elif not stack or stack.pop() != ch`); `return not stack` still catches
#   openers left over at the end.
# ---
import random


# @prefill-start
class Solution:
    def isValid(self, s: str) -> bool:
        # @prefill-end
        # @type-start
        pairs = {"(": ")", "[": "]", "{": "}"}
        stack = []
        for ch in s:
            if ch in pairs:
                stack.append(pairs[ch])
            elif not stack or stack.pop() != ch:
                return False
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
    assert s.isValid("[") is False
    assert s.isValid("}") is False
    assert s.isValid("({[]})") is True


def test_wrong_kind_or_order():
    s = Solution()
    assert s.isValid("{)") is False
    assert s.isValid("[(])") is False
    assert s.isValid("()(") is False
    assert s.isValid("())") is False


def test_random_against_brute():
    s = Solution()
    rng = random.Random(202)
    valid = 0
    for _ in range(400):
        text = random_text(rng)
        expected = brute_is_valid(text)
        valid += expected
        assert s.isValid(text) is expected
    assert 100 < valid < 350
