# ---
# id: lc.alien-dictionary
# title: Alien Dictionary
# kind: problem
# topics: [graph, topological-order, string]
# patterns: [topo-sort, bfs]
# structures: [adjacency-list, deque, hashmap, set]
# difficulty: hard
# sources: [neetcode-150, blind-75]
# leetcode: {id: 269, slug: alien-dictionary}
# complexity: {time: "O(C), C = total letters", space: "O(U + E)"}
# prompt: A list of words is sorted by an unknown alphabet that uses the same
#   lowercase letters. Return a string with every letter that appears, in an order
#   consistent with that sorting, or "" if no alphabet could produce it. Any valid
#   order is accepted.
# notes: Each adjacent pair of words gives at most one edge, from its first differing
#   letters. A longer word before its own prefix is impossible. Then run Kahn's BFS;
#   if not every letter comes out, there is a cycle.
# ---
from collections import deque
from typing import List


# @prefill-start
class Solution:
    def alienOrder(self, words: List[str]) -> str:
        # @prefill-end
        # @type-start
        adj = {ch: set() for word in words for ch in word}
        indeg = {ch: 0 for ch in adj}
        for w1, w2 in zip(words, words[1:]):
            if len(w1) > len(w2) and w1.startswith(w2):
                return ""
            for a, b in zip(w1, w2):
                if a != b:
                    if b not in adj[a]:
                        adj[a].add(b)
                        indeg[b] += 1
                    break
        q = deque(ch for ch in indeg if indeg[ch] == 0)
        res = []
        while q:
            ch = q.popleft()
            res.append(ch)
            for nei in adj[ch]:
                indeg[nei] -= 1
                if indeg[nei] == 0:
                    q.append(nei)
        if len(res) < len(indeg):
            return ""
        return "".join(res)


# @type-end


# @tests
def is_valid(order, words):
    letters = {ch for word in words for ch in word}
    if sorted(order) != sorted(letters):
        return False
    rank = {ch: i for i, ch in enumerate(order)}
    keys = [[rank[ch] for ch in word] for word in words]
    return keys == sorted(keys)


def test_unique_orders():
    s = Solution()
    assert s.alienOrder(["q", "w", "e"]) == "qwe"
    assert s.alienOrder(["zb", "za", "bb", "ba"]) == "zba"
    assert s.alienOrder(["xyz", "xz", "y", "yzy"]) == "xyz"
    assert s.alienOrder(["aaa"]) == "a"


def test_valid_orders():
    s = Solution()
    for words in [
        ["mno"],
        ["ab", "ab", "abc"],
        ["dog", "dot", "god", "good"],
        ["kite", "kix", "lamp", "lab"],
    ]:
        assert is_valid(s.alienOrder(words), words)


def test_impossible():
    s = Solution()
    assert s.alienOrder(["abc", "ab"]) == ""
    assert s.alienOrder(["p", "q", "p"]) == ""
    assert s.alienOrder(["z", "a", "b", "a"]) == ""
    assert s.alienOrder(["ac", "ab", "bc", "ba", "ca"]) == ""
