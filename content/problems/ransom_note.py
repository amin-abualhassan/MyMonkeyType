# ---
# id: lc.ransom-note
# title: Ransom Note
# kind: problem
# topics: [string, hashing]
# patterns: [counting]
# structures: [counter]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 383, slug: ransom-note}
# complexity: {time: "O(m + n)", space: "O(26)"}
# prompt: Every letter cut out of a magazine can be glued into a note only once. Can
#   the note be spelled entirely with letters from the magazine? Both are lowercase
#   strings.
# notes: Count the magazine's letters, then spend one for each letter of the note; a
#   count already at zero means that letter has run out.
# ---
import random
from collections import Counter


# @prefill-start
class Solution:
    def canConstruct(self, ransomNote: str, magazine: str) -> bool:
        # @prefill-end
        # @type-start
        count = Counter(magazine)
        for ch in ransomNote:
            if count[ch] == 0:  # @blank
                return False
            count[ch] -= 1
        return True


# @type-end


# @tests
def brute_can_construct(note, magazine):
    return all(note.count(ch) <= magazine.count(ch) for ch in set(note))


def test_examples():
    s = Solution()
    assert s.canConstruct("noon", "onion") is True
    assert s.canConstruct("aab", "ab") is False
    assert s.canConstruct("cab", "abacus") is True


def test_edges():
    s = Solution()
    assert s.canConstruct("", "xyz") is True
    assert s.canConstruct("", "") is True
    assert s.canConstruct("q", "") is False
    assert s.canConstruct("zz", "zaz") is True
    assert s.canConstruct("zzz", "zaz") is False


def test_random_against_brute():
    rng = random.Random(383)
    for _ in range(400):
        note = "".join(rng.choice("abc") for _ in range(rng.randint(0, 5)))
        magazine = "".join(rng.choice("abc") for _ in range(rng.randint(0, 8)))
        assert Solution().canConstruct(note, magazine) == brute_can_construct(
            note, magazine
        )
