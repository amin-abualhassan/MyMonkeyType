# ---
# id: py.bitset-int
# title: An int as a set of letters (bit set)
# kind: idiom
# topics: [bit, bitmask]
# patterns: [bit-manip]
# structures: [bitset]
# difficulty: medium
# sources: [core]
# tags: [python-3.10]
# related: [py.grids-bits]
# complexity: {time: "O(len(word)) to build, O(1) per query", space: "O(1)"}
# notes: Bit i stands for letter i. Add with mask |= 1 << i, test with (mask >> i) & 1
#   and count members with bit_count() (3.10+). Two masks share nothing when
#   a & b == 0; in Python & binds tighter than ==, unlike C.
# ---
import random
import string


# @type-start
def letter_mask(word: str) -> int:
    mask = 0
    for c in word:
        mask |= 1 << (ord(c) - ord("a"))  # @blank
    return mask


m1, m2 = letter_mask("apple"), letter_mask("dusk")
has_p = (m1 >> (ord("p") - ord("a"))) & 1  # @blank
distinct = m1.bit_count()
disjoint = m1 & m2 == 0


# @type-end


# @tests
def test_letter_mask():
    assert letter_mask("") == 0
    assert letter_mask("a") == 1 and letter_mask("c") == 0b100
    assert letter_mask("aaa") == letter_mask("a")
    assert has_p == 1 and (m1 >> (ord("z") - ord("a"))) & 1 == 0
    assert distinct == 4
    assert disjoint
    assert not (letter_mask("apple") & letter_mask("lemon") == 0)
    assert letter_mask(string.ascii_lowercase) == (1 << 26) - 1
    assert letter_mask("ab") | letter_mask("bc") == letter_mask("abc")


def brute_letters(word: str) -> set[str]:
    return set(word)


def test_random_against_brute():
    rng = random.Random(26)
    letters = "abcdefgh"
    for _ in range(300):
        a = "".join(rng.choice(letters) for _ in range(rng.randint(0, 6)))
        b = "".join(rng.choice(letters) for _ in range(rng.randint(0, 6)))
        ma, mb = letter_mask(a), letter_mask(b)
        assert ma.bit_count() == len(brute_letters(a))
        assert (ma & mb == 0) == brute_letters(a).isdisjoint(b)
        assert (ma & mb).bit_count() == len(brute_letters(a) & brute_letters(b))
        for c in letters:
            assert ((ma >> (ord(c) - ord("a"))) & 1 == 1) == (c in brute_letters(a))
