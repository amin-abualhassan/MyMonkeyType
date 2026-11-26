# ---
# id: lc.word-ladder
# title: Word Ladder
# kind: problem
# topics: [graph, string]
# patterns: [bfs]
# structures: [deque, defaultdict, set]
# difficulty: hard
# sources: [neetcode-150, grind-75]
# leetcode: {id: 127, slug: word-ladder}
# complexity: {time: "O(n * L^2)", space: "O(n * L^2)"}
# prompt: Change beginWord into endWord one letter at a time, where every word after
#   the first (endWord included) must be in wordList. Return the number of words in
#   the shortest such chain, counting both ends, or 0 if there is none.
# notes: Bucket the words by wildcard pattern (`c*ld`) so neighbours come from L
#   lookups instead of comparing every pair. BFS level by level; mark a word seen when
#   it is queued, not when it is popped.
# ---
from collections import defaultdict, deque
from typing import List


# @prefill-start
class Solution:
    def ladderLength(self, beginWord: str, endWord: str, wordList: List[str]) -> int:
        # @prefill-end
        # @type-start
        if endWord not in wordList:
            return 0
        adj = defaultdict(list)
        for word in wordList:
            for j in range(len(word)):
                pattern = word[:j] + "*" + word[j + 1 :]
                adj[pattern].append(word)
        seen = {beginWord}
        q = deque([beginWord])
        res = 1
        while q:
            for _ in range(len(q)):
                word = q.popleft()
                if word == endWord:
                    return res
                for j in range(len(word)):
                    pattern = word[:j] + "*" + word[j + 1 :]
                    for nei in adj[pattern]:
                        if nei not in seen:
                            seen.add(nei)
                            q.append(nei)
            res += 1
        return 0


# @type-end


# @tests
def test_shortest_chain():
    s = Solution()
    words = ["cord", "card", "ward", "warm", "word", "worm", "core"]
    assert s.ladderLength("cold", "warm", words) == 5
    assert s.ladderLength("cat", "cot", ["cot"]) == 2
    detour = ["load", "goad", "gold", "leap", "lean", "loan", "goan"]
    assert s.ladderLength("lead", "gold", detour) == 4


def test_no_chain():
    s = Solution()
    assert s.ladderLength("cold", "warm", ["cord", "card", "ward"]) == 0
    assert s.ladderLength("abc", "xyz", ["xyz", "abd", "xbd"]) == 0
    assert s.ladderLength("ab", "cd", []) == 0


def test_word_list_not_changed():
    s = Solution()
    words = ["dog", "dig", "fig"]
    assert s.ladderLength("dot", "fig", words) == 4
    assert words == ["dog", "dig", "fig"]
