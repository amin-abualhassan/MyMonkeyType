# ---
# id: lc.evaluate-reverse-polish-notation
# title: Evaluate Reverse Polish Notation
# kind: problem
# topics: [stack, math]
# structures: [stack]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 150, slug: evaluate-reverse-polish-notation}
# related: [lc.basic-calculator]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: An arithmetic expression comes as a list of tokens in postfix order (each
#   operator follows its two operands): integers and the operators + - * /. Compute
#   its integer value; division drops the fractional part, rounding toward zero.
# notes: Pop the right operand first, then the left; the order matters for - and /.
#   Python's // floors, so use int(a / b) to truncate toward zero.
# ---
import random
from typing import List


# @prefill-start
class Solution:
    def evalRPN(self, tokens: List[str]) -> int:
        # @prefill-end
        # @type-start
        stack = []
        for t in tokens:
            if t in {"+", "-", "*", "/"}:
                b, a = stack.pop(), stack.pop()  # @blank
                if t == "+":
                    stack.append(a + b)
                elif t == "-":
                    stack.append(a - b)
                elif t == "*":
                    stack.append(a * b)
                else:
                    stack.append(int(a / b))  # @blank
            else:
                stack.append(int(t))
        return stack[0]


# @type-end


# @tests
OPS = {"+", "-", "*", "/"}


def trunc_div(a, b):
    q = abs(a) // abs(b)
    return q if (a < 0) == (b < 0) else -q


def brute_eval_rpn(tokens):
    items = list(tokens)
    while len(items) > 1:
        i = next(i for i, t in enumerate(items) if t in OPS)
        a, b, op = int(items[i - 2]), int(items[i - 1]), items[i]
        if op == "+":
            val = a + b
        elif op == "-":
            val = a - b
        elif op == "*":
            val = a * b
        else:
            val = trunc_div(a, b)
        items[i - 2 : i + 1] = [str(val)]
    return int(items[0])


def random_rpn(rng):
    tokens, depth = [], 0
    for _ in range(rng.randint(1, 6)):
        tokens.append(str(rng.randint(-9, 9)))
        depth += 1
        while depth >= 2 and rng.random() < 0.5:
            tokens.append(rng.choice(sorted(OPS)))
            depth -= 1
    while depth >= 2:
        tokens.append(rng.choice(sorted(OPS)))
        depth -= 1
    return tokens


def test_examples():
    s = Solution()
    assert s.evalRPN(["5", "1", "2", "+", "*"]) == 15
    assert s.evalRPN(["2", "5", "-"]) == -3
    assert s.evalRPN(["6", "1", "3", "-", "/"]) == -3
    assert s.evalRPN(["4", "-6", "8", "*", "+"]) == -44


def test_truncating_division():
    s = Solution()
    assert s.evalRPN(["7", "-2", "/"]) == -3
    assert s.evalRPN(["-7", "2", "/"]) == -3
    assert s.evalRPN(["7", "2", "/"]) == 3
    assert s.evalRPN(["1", "5", "/"]) == 0


def test_single_number():
    s = Solution()
    assert s.evalRPN(["42"]) == 42
    assert s.evalRPN(["-8"]) == -8


def test_random_against_brute():
    s = Solution()
    rng = random.Random(150)
    checked = 0
    for _ in range(400):
        tokens = random_rpn(rng)
        try:
            expected = brute_eval_rpn(tokens)
        except ZeroDivisionError:
            continue
        assert s.evalRPN(tokens) == expected
        checked += 1
    assert checked > 300
