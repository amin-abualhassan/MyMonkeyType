# ---
# id: gotcha.is-vs-equals
# title: Compare values with ==, and None with is
# kind: gotcha
# topics: [control-flow]
# structures: [list]
# difficulty: easy
# sources: [core]
# tags: [identity, none, small-int-cache]
# prompt: Write first_mismatch(a, b) that returns the first index where the two lists
#   hold different values (None if they agree over their shared length), and
#   same_values(a, b) on top of it.
# notes: `is` asks whether both names point at the same object. CPython caches the
#   ints -5..256, so `x is y` passes small tests and fails for 1000: compare values
#   with == and !=, and keep `is` for None.
# related: [gotcha.zero-is-falsy]
# ---


# @type-start
def first_mismatch(a: list[int], b: list[int]) -> int | None:
    for i, (x, y) in enumerate(zip(a, b)):
        if x != y:  # @blank
            return i
    return None


def same_values(a: list[int], b: list[int]) -> bool:
    return len(a) == len(b) and first_mismatch(a, b) is None


# @type-end


# @tests
def test_first_mismatch():
    assert first_mismatch([1, 2, 3], [1, 5, 3]) == 1
    assert first_mismatch([4], [9]) == 0
    assert first_mismatch([], []) is None
    assert first_mismatch([1, 2], [1, 2, 3]) is None


def test_equal_big_ints_are_different_objects():
    a = [10**6 + i for i in range(5)]
    b = [int(str(x)) for x in a]
    assert all(x is not y for x, y in zip(a, b))
    assert first_mismatch(a, b) is None
    assert same_values(a, b)
    assert not same_values(a, b[:-1])
    assert not same_values([7], [8])


def test_the_trap_it_avoids():
    seven = 7
    assert int("7") is seven
    big = 1000
    assert int("1000") == big
    assert int("1000") is not big
    word = "interview"
    built = "".join(["inter", "view"])
    assert built == word
    assert built is not word
    a = [5, 1000, 70000]
    b = [int(str(x)) for x in a]
    bad = [i for i, (x, y) in enumerate(zip(a, b)) if x is not y]
    assert bad == [1, 2]
