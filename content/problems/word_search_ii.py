# ---
# id: lc.word-search-ii
# title: Word Search II
# kind: problem
# topics: [trie, backtracking, grid, string]
# patterns: [backtracking, dfs]
# structures: [trie, grid]
# difficulty: hard
# sources: [neetcode-150, blind-75]
# leetcode: {id: 212, slug: word-search-ii}
# complexity: {time: "O(rows * cols * 3^L)", space: "O(total letters in words)"}
# prompt: A grid of letters and a list of distinct words. Return every word that can
#   be spelled by a path stepping up, down, left or right between cells, using each
#   cell at most once per word. Any order.
# notes: Put all words in a trie and walk it while you DFS the grid, so one search
#   finds every word. Pop the end marker once a word is found (no duplicates) and cut
#   emptied branches from their parent so dead paths are never walked again.
# ---
from typing import List


# @prefill-start
class Solution:
    def findWords(self, board: List[List[str]], words: List[str]) -> List[str]:
        # @prefill-end
        # @type-start
        root = {}
        for word in words:
            node = root
            for ch in word:
                node = node.setdefault(ch, {})
            node["$"] = word
        rows, cols = len(board), len(board[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]
        res = []

        def dfs(r: int, c: int, parent: dict) -> None:
            ch = board[r][c]
            node = parent[ch]
            word = node.pop("$", None)
            if word:
                res.append(word)
            board[r][c] = "#"
            for dr, dc in dirs:
                nr, nc = r + dr, c + dc
                if 0 <= nr < rows and 0 <= nc < cols and board[nr][nc] in node:
                    dfs(nr, nc, node)
            board[r][c] = ch
            if not node:
                parent.pop(ch)

        for r in range(rows):
            for c in range(cols):
                if board[r][c] in root:
                    dfs(r, c, root)
        return res


# @type-end


# @tests
def grid(*lines):
    return [list(line) for line in lines]


def test_finds_words():
    board = grid("cats", "aone", "rtdx")
    words = ["cat", "cart", "tone", "note", "dog", "cats", "toad"]
    res = Solution().findWords(board, words)
    assert sorted(res) == ["cart", "cat", "cats", "tone"]
    assert board == grid("cats", "aone", "rtdx")


def test_no_cell_reuse_and_no_duplicates():
    assert Solution().findWords(grid("ab"), ["aba", "ab", "ba"]) == ["ab", "ba"]
    res = Solution().findWords(grid("aa", "aa"), ["aaaa", "aaaaa"])
    assert res == ["aaaa"]
    assert Solution().findWords(grid("xy"), ["yz", "q"]) == []


def test_single_cell_and_prefix_words():
    assert Solution().findWords(grid("k"), ["k", "kk"]) == ["k"]
    res = Solution().findWords(grid("pea", "xxr"), ["p", "pe", "pea", "pear"])
    assert sorted(res) == ["p", "pe", "pea", "pear"]
