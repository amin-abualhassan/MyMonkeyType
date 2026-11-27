# ---
# id: lc.letter-combinations-of-a-phone-number
# title: Letter Combinations of a Phone Number
# kind: problem
# topics: [backtracking, recursion, string, combinatorics]
# patterns: [backtracking]
# structures: [hashmap, string]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 17, slug: letter-combinations-of-a-phone-number}
# complexity: {time: "O(n * 4^n)", space: "O(n) besides the output"}
# prompt: Each phone key 2 to 9 carries letters (2 abc, 3 def, 4 ghi, 5 jkl, 6 mno,
#   7 pqrs, 8 tuv, 9 wxyz). For a string of such digits, list every letter string
#   you can get by taking one letter from each key in order. An empty digit string
#   gives an empty list.
# notes: One recursion level per digit and one branch per letter on its key. Handle
#   empty input first: it must give [], not [""].
# blanks: ["keys[digits[i]]"]
# ---
import random
from itertools import product
from typing import List


# @prefill-start
class Solution:
    def letterCombinations(self, digits: str) -> List[str]:
        # @prefill-end
        # @type-start
        if not digits:
            return []
        keys = {
            "2": "abc",
            "3": "def",
            "4": "ghi",
            "5": "jkl",
            "6": "mno",
            "7": "pqrs",
            "8": "tuv",
            "9": "wxyz",
        }
        res = []
        path = []

        def backtrack(i: int) -> None:
            if i == len(digits):
                res.append("".join(path))
                return
            for ch in keys[digits[i]]:
                path.append(ch)
                backtrack(i + 1)
                path.pop()

        backtrack(0)
        return res


# @type-end


# @tests
KEYS = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl"}
KEYS.update({"6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"})


def brute_letter_combinations(digits):
    if not digits:
        return []
    return ["".join(p) for p in product(*(KEYS[d] for d in digits))]


def test_letter_combinations():
    s = Solution()
    res = s.letterCombinations("94")
    assert sorted(res) == "wg wh wi xg xh xi yg yh yi zg zh zi".split()
    res = s.letterCombinations("28")
    assert sorted(res) == "at au av bt bu bv ct cu cv".split()


def test_edges():
    s = Solution()
    assert s.letterCombinations("") == []
    assert sorted(s.letterCombinations("6")) == ["m", "n", "o"]
    res = s.letterCombinations("77")
    assert len(res) == len(set(res)) == 16
    assert "sp" in res and "pp" in res


def test_random_against_brute():
    rng = random.Random(17)
    for _ in range(200):
        digits = "".join(rng.choice("23456789") for _ in range(rng.randint(0, 4)))
        res = Solution().letterCombinations(digits)
        assert sorted(res) == sorted(brute_letter_combinations(digits))
