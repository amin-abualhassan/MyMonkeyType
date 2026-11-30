# ---
# id: lc.ransom-note.resolve-count-list
# title: "Ransom Note (re-solve: a 26-slot count list)"
# kind: problem
# topics: [string, hashing]
# patterns: [counting]
# structures: [array]
# difficulty: easy
# sources: [grind-75]
# leetcode: {id: 383, slug: ransom-note}
# complexity: {time: "O(m + n)", space: "O(26)"}
# variant_of: lc.ransom-note
# drill_type: resolve
# recall: true
# requires: [ord]
# prompt: Re-solve Ransom Note from a blank editor, in this style - a 26-slot count
#   list filled from the magazine, then for each note letter return False if its slot
#   is already 0, else take one from it.
# notes: Index letters with ord(ch) - ord("a"): no hashing and a fixed 26 slots. It
#   stops at the first letter that runs out, but only fits lowercase English letters.
# ---
import random


# @prefill-start
class Solution:
    def canConstruct(self, ransomNote: str, magazine: str) -> bool:
        # @prefill-end
        # @type-start
        count = [0] * 26
        for ch in magazine:
            count[ord(ch) - ord("a")] += 1
        for ch in ransomNote:
            i = ord(ch) - ord("a")
            if count[i] == 0:
                return False
            count[i] -= 1
        return True


# @type-end


# @tests
def brute_can_construct(note, magazine):
    return all(note.count(ch) <= magazine.count(ch) for ch in set(note))


def test_examples():
    s = Solution()
    assert s.canConstruct("kayak", "kkaayy") is True
    assert s.canConstruct("abc", "cba") is True
    assert s.canConstruct("zoo", "zo") is False


def test_edges():
    s = Solution()
    assert s.canConstruct("", "abc") is True
    assert s.canConstruct("", "") is True
    assert s.canConstruct("e", "") is False
    assert s.canConstruct("dd", "d") is False
    assert s.canConstruct("az", "za") is True


def test_random_against_brute():
    rng = random.Random(3832)
    for _ in range(300):
        note = "".join(rng.choice("amz") for _ in range(rng.randint(0, 5)))
        magazine = "".join(rng.choice("amz") for _ in range(rng.randint(0, 8)))
        assert Solution().canConstruct(note, magazine) == brute_can_construct(
            note, magazine
        )
