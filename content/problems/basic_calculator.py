# ---
# id: lc.basic-calculator
# title: Basic Calculator
# kind: problem
# topics: [string, stack, math, parsing]
# structures: [stack]
# difficulty: hard
# sources: [grind-75]
# leetcode: {id: 224, slug: basic-calculator}
# related: [lc.evaluate-reverse-polish-notation]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Evaluate a valid arithmetic expression string made of non-negative integers,
#   binary + and -, parentheses and spaces, without eval. A minus may also negate a
#   number or a bracketed group, as in -(2 + 3); a plus is never used that way.
# notes: Keep a running total, the current number and the sign before it. On ( push
#   (total, sign) and start fresh; on ) finish the inner total, then fold it into the
#   outer one: total = prev + prev_sign * total.
# ---
import random


# @prefill-start
class Solution:
    def calculate(self, s: str) -> int:
        # @prefill-end
        # @type-start
        res = 0
        num = 0
        sign = 1
        stack = []
        for ch in s:
            if ch.isdigit():
                num = num * 10 + int(ch)
            elif ch in "+-":
                res += sign * num
                num = 0
                sign = 1 if ch == "+" else -1
            elif ch == "(":
                stack.append((res, sign))  # @blank
                res, sign = 0, 1
            elif ch == ")":
                res += sign * num
                num = 0
                prev, prev_sign = stack.pop()
                res = prev + prev_sign * res  # @blank
        return res + sign * num


# @type-end


# @tests
def brute_calculate(s):
    return eval(s)  # reference only: the generator emits nothing but + - ( ) digits


def random_expr(rng, depth):
    parts = []
    for k in range(rng.randint(1, 3)):
        if depth > 0 and rng.random() < 0.35:
            term = ["("] + random_expr(rng, depth - 1) + [")"]
        else:
            term = [str(rng.randint(0, 40))]
        if k > 0:
            parts.append(rng.choice("+-"))
        elif rng.random() < 0.25:
            parts.append("-")
        parts.extend(term)
    return parts


def test_examples():
    s = Solution()
    assert s.calculate("7") == 7
    assert s.calculate(" 12 - 3 + 1 ") == 10
    assert s.calculate("10 - (2 + (3 - 8))") == 13
    assert s.calculate("(5-(6+4))-(1)") == -6


def test_unary_minus_and_spacing():
    s = Solution()
    assert s.calculate("-(4 - 6) + 1") == 3
    assert s.calculate("-7+2") == -5
    assert s.calculate("3 - (  -2)") == 5
    assert s.calculate("2-(-(3+1))") == 6
    assert s.calculate("  305 ") == 305
    assert s.calculate("1-(2-(3-(4)))") == -2


def test_random_against_brute():
    s = Solution()
    rng = random.Random(224)
    for _ in range(400):
        tokens = random_expr(rng, 3)
        text = "".join(t + rng.choice(["", "", " "]) for t in tokens)
        assert s.calculate(text) == brute_calculate(text)
