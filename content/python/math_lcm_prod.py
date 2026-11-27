# ---
# id: py.math-lcm-prod
# title: math.lcm, math.prod and gcd over a list
# kind: idiom
# topics: [math, number-theory]
# difficulty: easy
# sources: [core]
# tags: [gotcha, python-3.9]
# related: [py.strings-math]
# complexity: {time: "O(k log m) for k numbers up to m", space: "O(1)"}
# notes: math.gcd and math.lcm take any number of arguments (3.9+), and a * b // gcd
#   is the two-number lcm. Start reduce(math.gcd, nums, 0) at 0 since gcd(0, x) is x,
#   so an empty list gives 0, not a TypeError. math.prod of nothing is 1.
# ---
import math
from functools import reduce

periods = [4, 6, 10]
a, b = 21, 6
n = 345
nums = [12, 18, 30]

# @type-start
meet = math.lcm(*periods)  # @blank
pair_lcm = a * b // math.gcd(a, b)
digit_product = math.prod(int(d) for d in str(n))
step = reduce(math.gcd, nums, 0)  # @blank
# @type-end


# @tests
def test_lcm_prod_gcd():
    assert meet == 60
    assert all(meet % p == 0 for p in periods)
    assert pair_lcm == 42 == math.lcm(a, b)
    assert digit_product == 60
    assert step == 6 == math.gcd(*nums)
    assert reduce(math.gcd, [], 0) == 0
    assert reduce(math.gcd, [7], 0) == 7
    assert math.lcm() == 1 and math.gcd() == 0
    assert math.prod([]) == 1 and math.prod([2, 3], start=5) == 30
    assert math.lcm(4, 0) == 0
    assert math.gcd(-12, 18) == 6
    try:
        reduce(math.gcd, [])
        raised = False
    except TypeError:
        raised = True
    assert raised
