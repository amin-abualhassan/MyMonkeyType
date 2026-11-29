# ---
# id: lc.group-anagrams.resolve-count-tuple
# title: "Group Anagrams (re-solve: 26-slot count tuple key)"
# kind: problem
# topics: [string, hashing]
# patterns: [hashing, counting]
# structures: [defaultdict, tuple]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 49, slug: group-anagrams}
# complexity: {time: "O(n * k)", space: "O(n * k)"}
# variant_of: lc.group-anagrams
# drill_type: resolve
# recall: true
# requires: [ord]
# prompt: Re-solve Group Anagrams from a blank editor, in this style - for each word
#   fill a 26-slot count list, turn it into a tuple and use that as the key of a
#   defaultdict(list); return the dict's values as a list.
# notes: A list can't be a dict key, so the counts become a tuple. Counting is O(k)
#   per word, faster than sorting it, at the cost of a 26-slot key per group.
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
            count = [0] * 26
            for ch in s:
                count[ord(ch) - ord("a")] += 1
            groups[tuple(count)].append(s)
        return list(groups.values())


# @type-end


# @tests
def normalise(groups):
    return sorted(sorted(g) for g in groups)


def brute_group_anagrams(strs):
    groups = []
    for s in strs:
        for g in groups:
            if sorted(g[0]) == sorted(s):
                g.append(s)
                break
        else:
            groups.append([s])
    return groups


def test_examples():
    s = Solution()
    got = s.groupAnagrams(["least", "slate", "steal", "tales", "stale", "salt", "last"])
    assert normalise(got) == [
        ["last", "salt"],
        ["least", "slate", "stale", "steal", "tales"],
    ]
    got = s.groupAnagrams(["arc", "car", "zoo"])
    assert normalise(got) == [["arc", "car"], ["zoo"]]


def test_edges():
    s = Solution()
    assert s.groupAnagrams([]) == []
    assert normalise(s.groupAnagrams(["", "b", ""])) == [["", ""], ["b"]]
    assert normalise(s.groupAnagrams(["ab", "abb", "ba"])) == [["ab", "ba"], ["abb"]]
    assert normalise(s.groupAnagrams(["zy", "yz", "zy"])) == [["yz", "zy", "zy"]]


def test_random_against_brute():
    rng = random.Random(492)
    for _ in range(300):
        strs = [
            "".join(rng.choice("abz") for _ in range(rng.randint(0, 3)))
            for _ in range(rng.randint(0, 8))
        ]
        got = Solution().groupAnagrams(strs)
        assert normalise(got) == normalise(brute_group_anagrams(strs))
