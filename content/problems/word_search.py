# ---
# id: lc.word-search
# title: Word Search
# kind: problem
# topics: [backtracking, grid, string]
# patterns: [backtracking, dfs]
# structures: [grid]
# difficulty: medium
# sources: [neetcode-150, blind-75, grind-75]
# leetcode: {id: 79, slug: word-search}
# complexity: {time: "O(rows * cols * 3^L)", space: "O(L)"}
# prompt: A grid of letters and a word. Decide whether the word can be spelled along
#   a path that steps up, down, left or right from cell to cell and never visits the
#   same cell twice.
# notes: Overwrite the cell with a marker before exploring its neighbours and put the
#   letter back afterwards, so a path never reuses a cell and the board ends
#   unchanged. Check i == len(word) before the bounds check.
# related: [lc.word-search-ii]
# ---
import random
from itertools import permutations
from typing import List


# @prefill-start
class Solution:
    def exist(self, board: List[List[str]], word: str) -> bool:
        # @prefill-end
        # @type-start
        rows, cols = len(board), len(board[0])
        dirs = [(1, 0), (-1, 0), (0, 1), (0, -1)]

        def dfs(r: int, c: int, i: int) -> bool:
            if i == len(word):
                return True
            if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[i]:
                return False
            board[r][c] = "#"  # @blank
            found = any(dfs(r + dr, c + dc, i + 1) for dr, dc in dirs)
            board[r][c] = word[i]  # @blank
            return found

        for r in range(rows):
            for c in range(cols):
                if dfs(r, c, 0):
                    return True
        return False


# @type-end


# @tests
def grid(*lines):
    return [list(line) for line in lines]


def brute_exist(board, word):
    cells = [(r, c) for r in range(len(board)) for c in range(len(board[0]))]
    for path in permutations(cells, len(word)):
        if any(board[r][c] != ch for (r, c), ch in zip(path, word)):
            continue
        steps = zip(path, path[1:])
        if all(abs(r1 - r2) + abs(c1 - c2) == 1 for (r1, c1), (r2, c2) in steps):
            return True
    return False


def test_exist():
    board = grid("cats", "aone", "rtdx")
    s = Solution()
    assert s.exist(board, "cart")
    assert s.exist(board, "tone")
    assert s.exist(board, "send")
    assert not s.exist(board, "cast")
    assert not s.exist(board, "cac")
    assert board == grid("cats", "aone", "rtdx")


def test_edges():
    s = Solution()
    assert s.exist(grid("q"), "q")
    assert not s.exist(grid("q"), "qq")
    assert not s.exist(grid("ab"), "aba")
    assert s.exist(grid("ab", "ba"), "abab")
    assert not s.exist(grid("ab"), "abc")


def test_random_against_brute():
    rng = random.Random(79)
    for _ in range(250):
        rows, cols = rng.randint(1, 3), rng.randint(1, 3)
        board = [[rng.choice("ab") for _ in range(cols)] for _ in range(rows)]
        word = "".join(rng.choice("ab") for _ in range(rng.randint(1, 4)))
        copy = [row[:] for row in board]
        assert Solution().exist(board, word) == brute_exist(copy, word)
        assert board == copy
