# ---
# id: lc.group-anagrams
# title: Group Anagrams
# kind: problem
# topics: [string, hashing]
# patterns: [hashing, counting]
# structures: [defaultdict, tuple]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 49, slug: group-anagrams}
# complexity: {time: "O(n * k)", space: "O(n * k)"}
# prompt: Split a list of lowercase words into groups so that the words in each group
#   are rearrangements of one another. Return the list of groups; neither the groups
#   nor the words inside a group have to be in a particular order.
# notes: Two words are anagrams exactly when their letter counts match, so a tuple of
#   26 counts is a hashable key for a defaultdict(list). Sorting each word as the key
#   also works, at O(k log k) per word.
# ---
import random
from collections import Counter, defaultdict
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
                count[ord(ch) - ord("a")] += 1  # @blank
            groups[tuple(count)].append(s)  # @blank
        return list(groups.values())


# @type-end


# @tests
def normalise(groups):
    return sorted(sorted(g) for g in groups)


def brute_group_anagrams(strs):
    groups = []
    for s in strs:
        for g in groups:
            if Counter(g[0]) == Counter(s):
                g.append(s)
                break
        else:
            groups.append([s])
    return groups


def test_examples():
    s = Solution()
    got = s.groupAnagrams(["stop", "pots", "tops", "spot", "post", "opts", "top"])
    assert normalise(got) == [
        ["opts", "post", "pots", "spot", "stop", "tops"],
        ["top"],
    ]
    got = s.groupAnagrams(["abc", "bca", "abd", "dab", "x"])
    assert normalise(got) == [["abc", "bca"], ["abd", "dab"], ["x"]]


def test_edges():
    s = Solution()
    assert s.groupAnagrams([]) == []
    assert normalise(s.groupAnagrams([""])) == [[""]]
    assert normalise(s.groupAnagrams(["", "", "a"])) == [["", ""], ["a"]]
    assert normalise(s.groupAnagrams(["ab", "ba", "ab"])) == [["ab", "ab", "ba"]]
    assert normalise(s.groupAnagrams(["aab", "abb"])) == [["aab"], ["abb"]]


def test_random_against_brute():
    rng = random.Random(49)
    for _ in range(300):
        strs = [
            "".join(rng.choice("abc") for _ in range(rng.randint(0, 3)))
            for _ in range(rng.randint(0, 8))
        ]
        got = Solution().groupAnagrams(strs)
        assert normalise(got) == normalise(brute_group_anagrams(strs))
