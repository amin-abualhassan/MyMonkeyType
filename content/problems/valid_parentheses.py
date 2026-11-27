# ---
# id: lc.valid-parentheses
# title: Valid Parentheses
# kind: problem
# topics: [string, stack]
# structures: [stack, hashmap]
# difficulty: easy
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 20, slug: valid-parentheses}
# related: [lc.generate-parentheses]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: A string holds only the six characters ( ) [ ] { }. Decide whether it is
#   well formed: every closer matches the kind of the most recent unclosed opener,
#   and nothing is left open at the end.
# notes: Push openers; on a closer the stack must be non-empty and its top must be the
#   matching opener. The trap is the end: leftover openers mean invalid, so return
#   `not stack`.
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
                if not stack or stack[-1] != pairs[ch]:  # @blank
                    return False
                stack.pop()
            else:
                stack.append(ch)
        return not stack  # @blank


# @type-end


# @tests
def brute_is_valid(s):
    prev = None
    while prev != s:
        prev = s
        s = s.replace("()", "").replace("[]", "").replace("{}", "")
    return s == ""


def random_brackets(rng):
    out, closers = [], []
    for _ in range(rng.randint(0, 8)):
        if closers and rng.random() < 0.5:
            out.append(closers.pop())
        else:
            opener, closer = rng.choice(["()", "[]", "{}"])
            out.append(opener)
            closers.append(closer)
    out.extend(reversed(closers))
    if out and rng.random() < 0.5:
        out[rng.randrange(len(out))] = rng.choice("()[]{}")
    return "".join(out)


def test_valid():
    s = Solution()
    assert s.isValid("[]")
    assert s.isValid("{[()()]}")
    assert s.isValid("[](){}")
    assert s.isValid("")


def test_invalid():
    s = Solution()
    assert not s.isValid("[}")
    assert not s.isValid("{(})")
    assert not s.isValid("((")
    assert not s.isValid("]")
    assert not s.isValid("())")
    assert not s.isValid("{")


def test_random_against_brute():
    s = Solution()
    rng = random.Random(20)
    valid = 0
    for _ in range(400):
        text = random_brackets(rng)
        expected = brute_is_valid(text)
        valid += expected
        assert s.isValid(text) == expected
    assert valid > 50
