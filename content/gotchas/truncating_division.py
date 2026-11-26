# ---
# id: gotcha.truncating-division
# title: Division that truncates toward zero, int(a / b) not //
# kind: gotcha
# topics: [math]
# difficulty: easy
# sources: [core]
# tags: [division, negatives, rpn]
# prompt: Write apply_op(op, a, b) for the four operators + - * / on integers, where
#   division truncates toward zero as in C or Java.
# notes: Python's // floors toward negative infinity, so -7 // 2 is -4, while
#   truncation gives -3: use int(a / b). It is exact for 32-bit inputs (floats hold
#   53 bits). Same split for %: -7 % 2 is 1 in Python, -1 in C.
# ---
import math


# @type-start
def apply_op(op: str, a: int, b: int) -> int:
    if op == "+":
        return a + b
    if op == "-":
        return a - b
    if op == "*":
        return a * b
    return int(a / b)


# @type-end


# @tests
def test_division_truncates_toward_zero():
    assert apply_op("/", 7, 2) == 3
    assert apply_op("/", -7, 2) == -3
    assert apply_op("/", 7, -2) == -3
    assert apply_op("/", -6, 3) == -2
    assert apply_op("/", 1, 5) == 0


def test_other_operators():
    assert apply_op("+", -4, 9) == 5
    assert apply_op("-", 3, 10) == -7
    assert apply_op("*", -3, 4) == -12


def test_the_trap_it_avoids():
    assert -7 // 2 == -4
    assert 7 // -2 == -4
    assert 7 // 2 == int(7 / 2)
    assert -7 % 2 == 1
    assert math.fmod(-7, 2) == -1
