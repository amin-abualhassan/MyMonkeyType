# ---
# id: lc.design-add-and-search-words-data-structure
# title: Design Add And Search Words Data Structure
# kind: problem
# topics: [trie, design, string, backtracking]
# patterns: [dfs, design]
# structures: [trie, hashmap]
# difficulty: medium
# sources: [neetcode-150, blind-75]
# leetcode: {id: 211, slug: design-add-and-search-words-data-structure}
# related: [lc.implement-trie-prefix-tree, ds.trie]
# complexity: {time: "O(L) add, O(26^L) search worst case", space: "O(total letters)"}
# prompt: Design a store of lowercase words. addWord(word) saves a word; search(pattern)
#   says whether some saved word has exactly the pattern's length and matches it
#   letter by letter, where a dot in the pattern stands for any one letter.
# notes: Keep the words in a trie. Search with a DFS over (index, node): a letter
#   follows one child, a dot tries every child, and the pattern's end only matches on
#   a node that ends a word.
# blanks: ["return node.is_end", "node.children.values()"]
# ---
import random


class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False


# @prefill-start
class WordDictionary:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.root = TrieNode()

    def addWord(self, word: str) -> None:
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True

    def search(self, word: str) -> bool:
        def dfs(i: int, node: TrieNode) -> bool:
            if i == len(word):
                return node.is_end
            ch = word[i]
            if ch == ".":
                return any(dfs(i + 1, child) for child in node.children.values())
            if ch not in node.children:
                return False
            return dfs(i + 1, node.children[ch])

        return dfs(0, self.root)


# @type-end


# @tests
def test_wildcards():
    d = WordDictionary()
    for w in ["lamp", "limp", "lump", "map"]:
        d.addWord(w)
    assert d.search("l.mp") is True
    assert d.search(".ap") is True
    assert d.search("..mp") is True
    assert d.search("l..") is False
    assert d.search("l...s") is False


def test_exact_and_prefix():
    d = WordDictionary()
    d.addWord("bead")
    assert d.search("bead") is True
    assert d.search("bea") is False
    assert d.search("beads") is False
    assert d.search("b.a.") is True


def test_empty_and_all_dots():
    d = WordDictionary()
    assert d.search("a") is False
    assert d.search(".") is False
    d.addWord("q")
    assert d.search(".") is True
    assert d.search("..") is False


def brute_search(words, pattern):
    return any(
        len(w) == len(pattern) and all(p in (".", c) for p, c in zip(pattern, w))
        for w in words
    )


def test_random_against_brute():
    rng = random.Random(211)
    for _ in range(200):
        d, words = WordDictionary(), set()
        for _ in range(25):
            n = rng.randint(1, 4)
            if rng.random() < 0.4:
                word = "".join(rng.choice("ab") for _ in range(n))
                d.addWord(word)
                words.add(word)
            else:
                pattern = "".join(rng.choice("ab.") for _ in range(n))
                assert d.search(pattern) == brute_search(words, pattern)
