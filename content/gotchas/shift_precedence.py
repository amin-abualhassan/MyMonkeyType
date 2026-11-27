# ---
# id: gotcha.shift-precedence
# title: Parenthesise shifts, (1 << n) - 1 is not 1 << n - 1
# kind: gotcha
# topics: [bit, math]
# patterns: [bit-manip]
# structures: [bitset]
# difficulty: easy
# sources: [core]
# tags: [precedence, mask, bitmask-dp]
# prompt: Write low_bits(x, n) that keeps only the lowest n bits of x, and bit_at(x, i)
#   that returns bit i of x as 0 or 1.
# notes: + and - bind tighter than << and >>, so 1 << n - 1 is 1 << (n - 1), not n
#   one-bits: write (1 << n) - 1. And & binds tighter than comparisons, so
#   `a > 0 & b > 0` is a chained comparison, not a logical and: use `and`.
# related: [py.grids-bits]
# ---


# @type-start
def low_bits(x: int, n: int) -> int:
    mask = (1 << n) - 1  # @blank
    return x & mask


def bit_at(x: int, i: int) -> int:
    return (x >> i) & 1


# @type-end


# @tests
def test_low_bits():
    assert low_bits(0b10110, 3) == 0b110
    assert low_bits(255, 0) == 0
    assert low_bits(5, 10) == 5
    assert low_bits(-1, 4) == 15


def test_bit_at():
    assert [bit_at(0b1010, i) for i in range(4)] == [0, 1, 0, 1]
    assert bit_at(1 << 40, 40) == 1
    assert bit_at(0, 7) == 0


def test_the_trap_it_avoids():
    n = 3
    assert 1 << n - 1 == 4
    assert (1 << n) - 1 == 7
    assert 1 << n + 1 == 16
    assert (1 << n) + 1 == 9
    a, b = 5, 3
    assert (a > 0 & b > 0) is False
    assert (a > 0 and b > 0) is True
