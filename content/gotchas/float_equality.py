# ---
# id: gotcha.float-equality
# title: Compare floats with math.isclose, or stay in integers
# kind: gotcha
# topics: [math, geometry]
# structures: [tuple]
# difficulty: easy
# sources: [core]
# tags: [float, precision, isclose, slope]
# blanks: ["abs_tol=1e-9", "(r[1] - p[1]) * (q[0] - p[0])"]
# prompt: Write same_total(prices, total) that compares a float sum with a tolerance,
#   and collinear(p, q, r) that tells whether three integer points lie on one line
#   without dividing.
# notes: Floats are binary approximations (0.1 + 0.2 != 0.3), so compare them with
#   math.isclose, adding abs_tol when the target can be 0. For slopes, cross-multiply
#   integers instead of dividing: float slopes can collide, and vertical lines divide
#   by zero.
# related: [gotcha.truncating-division]
# ---
import math


# @type-start
def same_total(prices: list[float], total: float) -> bool:
    return math.isclose(sum(prices), total, abs_tol=1e-9)


def collinear(p: tuple[int, int], q: tuple[int, int], r: tuple[int, int]) -> bool:
    return (q[1] - p[1]) * (r[0] - p[0]) == (r[1] - p[1]) * (q[0] - p[0])


# @type-end


# @tests
def test_same_total():
    assert same_total([0.1, 0.2], 0.3)
    assert same_total([0.1, 0.2, -0.3], 0.0)
    assert same_total([], 0.0)
    assert not same_total([0.1, 0.2], 0.31)


def test_collinear():
    assert collinear((0, 0), (1, 1), (5, 5))
    assert collinear((2, 0), (2, 7), (2, -3))
    assert not collinear((0, 0), (1, 2), (2, 3))
    assert collinear((1, 1), (1, 1), (4, 9))
    p, q, r = (0, 0), (10**9, 10**9 - 1), (10**9 - 1, 10**9 - 2)
    assert not collinear(p, q, r)


def test_the_trap_it_avoids():
    assert 0.1 + 0.2 != 0.3
    total = 0.0
    for _ in range(10):
        total += 0.1
    assert total != 1.0
    assert math.isclose(total, 1.0)
    tiny = 0.1 + 0.2 - 0.3
    assert not math.isclose(tiny, 0.0)
    assert math.isclose(tiny, 0.0, abs_tol=1e-9)


def test_float_slopes_collide_and_divide_by_zero():
    p, q, r = (0, 0), (10**9, 10**9 - 1), (10**9 - 1, 10**9 - 2)
    assert (q[1] - p[1]) / (q[0] - p[0]) == (r[1] - p[1]) / (r[0] - p[0])
    a, b = (2, 0), (2, 7)
    raised = False
    try:
        (b[1] - a[1]) / (b[0] - a[0])
    except ZeroDivisionError:
        raised = True
    assert raised
