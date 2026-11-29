# ---
# id: lc.group-anagrams.resolve-sorted-key
# title: "Group Anagrams (re-solve: sorted-string key)"
# kind: problem
# topics: [string, hashing, sorting]
# patterns: [hashing]
# structures: [defaultdict, string]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 49, slug: group-anagrams}
# complexity: {time: "O(n * k log k)", space: "O(n * k)"}
# variant_of: lc.group-anagrams
# drill_type: resolve
# recall: true
# requires: [sorted]
# prompt: Re-solve Group Anagrams from a blank editor, in this style - a
#   defaultdict(list) keyed by each word's letters sorted and joined back into a
#   string, then return the dict's values as a list.
# notes: Anagrams sort to the same string, so it makes a natural key. Simplest to
#   recall, at O(k log k) per word instead of the O(k) of a letter-count tuple.
# ---
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def groupAnagrams(self, strs: List[str]) -> List[List[str]]:
        # @prefill-end
        # @type-start
        groups = defaultdict(list)
        for s in strs:
            groups["".join(sorted(s))].append(s)
        return list(groups.values())


# @type-end


# @tests
def normalise(groups):
    return sorted(sorted(g) for g in groups)


def brute_group_anagrams(strs):
    groups = []
    for s in strs:
        for g in groups:
            if len(g[0]) == len(s) and all(g[0].count(ch) == s.count(ch) for ch in s):
                g.append(s)
                break
        else:
            groups.append([s])
    return groups


def test_examples():
    s = Solution()
    got = s.groupAnagrams(["note", "tone", "stone", "onset", "notes", "one"])
    assert normalise(got) == [["note", "tone"], ["notes", "onset", "stone"], ["one"]]
    got = s.groupAnagrams(["race", "care", "acre", "cart"])
    assert normalise(got) == [["acre", "care", "race"], ["cart"]]


def test_edges():
    s = Solution()
    assert s.groupAnagrams([]) == []
    assert normalise(s.groupAnagrams([""])) == [[""]]
    assert normalise(s.groupAnagrams(["z", "z"])) == [["z", "z"]]
    assert normalise(s.groupAnagrams(["abb", "bab", "aab"])) == [
        ["aab"],
        ["abb", "bab"],
    ]


def test_random_against_brute():
    rng = random.Random(491)
    for _ in range(300):
        strs = [
            "".join(rng.choice("xyz") for _ in range(rng.randint(0, 3)))
            for _ in range(rng.randint(0, 8))
        ]
        got = Solution().groupAnagrams(strs)
        assert normalise(got) == normalise(brute_group_anagrams(strs))
