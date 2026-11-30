# ---
# id: lc.ransom-note.resolve-counter-subtraction
# title: "Ransom Note (re-solve: Counter subtraction)"
# kind: problem
# topics: [string, hashing, collections]
# patterns: [counting]
# structures: [counter]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 383, slug: ransom-note}
# complexity: {time: "O(m + n)", space: "O(26)"}
# variant_of: lc.ransom-note
# drill_type: resolve
# recall: true
# requires: [Counter]
# forbids: [For]
# prompt: Re-solve Ransom Note from a blank editor, in this style - subtract a Counter
#   of the magazine from a Counter of the note; the note can be built exactly when
#   nothing is left over.
# notes: Counter subtraction keeps only positive counts, so what remains is the
#   letters the magazine is short of, and an empty Counter is falsy.
# ---
import random
from collections import Counter


# @prefill-start
class Solution:
    def canConstruct(self, ransomNote: str, magazine: str) -> bool:
        # @prefill-end
        # @type-start
        missing = Counter(ransomNote) - Counter(magazine)
        return not missing


# @type-end


# @tests
def brute_can_construct(note, magazine):
    letters = list(magazine)
    for ch in note:
        if ch not in letters:
            return False
        letters.remove(ch)
    return True


def test_examples():
    s = Solution()
    assert s.canConstruct("abc", "cbad") is True
    assert s.canConstruct("bob", "bbo") is True
    assert s.canConstruct("bobb", "bbo") is False


def test_edges():
    s = Solution()
    assert s.canConstruct("", "") is True
    assert s.canConstruct("", "m") is True
    assert s.canConstruct("x", "") is False
    assert s.canConstruct("aa", "ab") is False


def test_random_against_brute():
    rng = random.Random(3831)
    for _ in range(300):
        note = "".join(rng.choice("xyz") for _ in range(rng.randint(0, 5)))
        magazine = "".join(rng.choice("xyz") for _ in range(rng.randint(0, 8)))
        assert Solution().canConstruct(note, magazine) == brute_can_construct(
            note, magazine
        )
