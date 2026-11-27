# ---
# id: lc.subsets-ii
# title: Subsets II
# kind: problem
# topics: [backtracking, recursion, combinatorics, sorting]
# patterns: [backtracking]
# structures: [list]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 90, slug: subsets-ii}
# complexity: {time: "O(n * 2^n)", space: "O(n) besides the output"}
# prompt: nums may hold the same value more than once. List every distinct subset,
#   the empty one included; two subsets holding the same values the same number of
#   times count as one and must appear only once.
# notes: Sort first, then skip nums[i] when i > start and it equals nums[i - 1]: a
#   repeated value may go deeper into the path, but never twice as the choice at the
#   same level.
# related: [lc.subsets, pattern.combinatorics.subsets]
# ---
import random
from itertools import combinations
from typing import List


# @prefill-start
class Solution:
    def subsetsWithDup(self, nums: List[int]) -> List[List[int]]:
        # @prefill-end
        # @type-start
        nums.sort()
        res = []
        path = []

        def backtrack(start: int) -> None:
            res.append(path[:])
            for i in range(start, len(nums)):
                if i > start and nums[i] == nums[i - 1]:  # @blank
                    continue
                path.append(nums[i])
                backtrack(i + 1)
                path.pop()

        backtrack(0)
        return res


# @type-end


# @tests
def normalise(groups):
    return sorted(tuple(sorted(g)) for g in groups)


def brute_subsets_with_dup(nums):
    found = set()
    for size in range(len(nums) + 1):
        for combo in combinations(sorted(nums), size):
            found.add(combo)
    return sorted(found)


def test_subsets_with_dup():
    s = Solution()
    assert normalise(s.subsetsWithDup([2, 1, 2])) == [
        (),
        (1,),
        (1, 2),
        (1, 2, 2),
        (2,),
        (2, 2),
    ]
    assert normalise(s.subsetsWithDup([5, 3])) == [(), (3,), (3, 5), (5,)]


def test_edges():
    s = Solution()
    assert s.subsetsWithDup([]) == [[]]
    assert normalise(s.subsetsWithDup([7, 7, 7])) == [(), (7,), (7, 7), (7, 7, 7)]
    assert len(s.subsetsWithDup([0, 0, 1, 1])) == 9


def test_random_against_brute():
    rng = random.Random(90)
    for _ in range(250):
        nums = [rng.randint(-2, 2) for _ in range(rng.randint(0, 7))]
        res = Solution().subsetsWithDup(nums[:])
        assert normalise(res) == brute_subsets_with_dup(nums)
