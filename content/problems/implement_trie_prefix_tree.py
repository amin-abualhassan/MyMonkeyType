# ---
# id: lc.implement-trie-prefix-tree
# title: Implement Trie Prefix Tree
# kind: problem
# topics: [trie, design, string]
# patterns: [design]
# structures: [trie, hashmap]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 208, slug: implement-trie-prefix-tree}
# related: [ds.trie, lc.word-search-ii]
# complexity: {time: "O(L) per call", space: "O(total letters inserted)"}
# prompt: Design a prefix tree of lowercase words. insert(word) stores a word,
#   search(word) answers whether that exact word was stored, and startsWith(prefix)
#   answers whether some stored word begins with the prefix.
# notes: Every node maps a letter to a child and flags where a stored word ends. search
#   and startsWith walk the same path; only search also needs the end flag.
# ---
import random


class TrieNode:
    def __init__(self):
        self.children = {}
        self.is_end = False


# @prefill-start
class Trie:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()  # @blank
            node = node.children[ch]
        node.is_end = True

    def search(self, word: str) -> bool:
        node = self.root
        for ch in word:
            if ch not in node.children:
                return False
            node = node.children[ch]
        return node.is_end  # @blank

    def startsWith(self, prefix: str) -> bool:
        node = self.root
        for ch in prefix:
            if ch not in node.children:
                return False
            node = node.children[ch]
        return True


# @type-end


# @tests
def test_words_and_prefixes():
    t = Trie()
    t.insert("tree")
    t.insert("trie")
    assert t.search("tree") is True
    assert t.search("tr") is False
    assert t.startsWith("tr") is True
    assert t.startsWith("tri") is True
    assert t.startsWith("trex") is False


def test_prefix_becomes_word():
    t = Trie()
    t.insert("cart")
    assert t.search("car") is False
    t.insert("car")
    assert t.search("car") is True
    assert t.search("cart") is True
    assert t.search("carts") is False


def test_empty_and_repeats():
    t = Trie()
    assert t.search("a") is False
    assert t.startsWith("a") is False
    t.insert("a")
    t.insert("a")
    assert t.search("a") is True
    assert t.startsWith("a") is True
    assert t.search("b") is False


def brute_answer(words, op, s):
    if op == "search":
        return s in words
    return any(w.startswith(s) for w in words)


def test_random_against_brute():
    rng = random.Random(208)
    for _ in range(200):
        t, words = Trie(), set()
        for _ in range(25):
            op = rng.choice(["insert", "search", "startsWith"])
            s = "".join(rng.choice("abc") for _ in range(rng.randint(1, 4)))
            if op == "insert":
                t.insert(s)
                words.add(s)
            else:
                assert getattr(t, op)(s) == brute_answer(words, op, s)
