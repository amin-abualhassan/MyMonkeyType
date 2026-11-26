# ---
# id: ds.trie
# title: Trie (insert, search, starts_with)
# kind: data-structure
# topics: [trie, string, tree]
# structures: [trie, hashmap]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(L) per operation", space: "O(total characters)"}
# prompt: A prefix tree over lowercase words. insert(word) adds a word, search(word)
#   says whether that exact word was inserted, starts_with(prefix) whether any word
#   begins with the prefix.
# notes: Each node maps a character to a child and marks where a word ends; search and
#   starts_with share one walk and differ only in checking is_end.
# ---


# @type-start
class TrieNode:
    def __init__(self) -> None:
        self.children: dict[str, TrieNode] = {}
        self.is_end = False


class Trie:
    def __init__(self) -> None:
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        node = self.root
        for ch in word:
            if ch not in node.children:
                node.children[ch] = TrieNode()
            node = node.children[ch]
        node.is_end = True

    def search(self, word: str) -> bool:
        node = self._walk(word)
        return node is not None and node.is_end

    def starts_with(self, prefix: str) -> bool:
        return self._walk(prefix) is not None

    def _walk(self, s: str) -> TrieNode | None:
        node = self.root
        for ch in s:
            if ch not in node.children:
                return None
            node = node.children[ch]
        return node


# @type-end


# @tests
def test_empty_trie():
    t = Trie()
    assert t.search("a") is False
    assert t.starts_with("a") is False
    assert t.starts_with("") is True


def test_word_versus_prefix():
    t = Trie()
    t.insert("apple")
    assert t.search("apple") is True
    assert t.search("app") is False
    assert t.starts_with("app") is True
    t.insert("app")
    assert t.search("app") is True
    assert t.search("apples") is False
    assert t.starts_with("apx") is False


def test_duplicates_and_branching():
    t = Trie()
    for w in ["car", "car", "cat", "dog"]:
        t.insert(w)
    assert t.search("car") and t.search("cat") and t.search("dog")
    assert t.search("ca") is False
    assert sorted(t.root.children["c"].children["a"].children) == ["r", "t"]
