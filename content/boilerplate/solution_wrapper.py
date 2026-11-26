# ---
# id: bp.solution-wrapper
# title: LeetCode Solution class with typing imports
# kind: boilerplate
# topics: [typing]
# structures: [array]
# difficulty: easy
# sources: [core]
# tags: [leetcode, solution-class, optional]
# prompt: Write the LeetCode-style wrapper - typing imports, class Solution and a
#   camelCase method firstIndex(nums, target) returning the first index of target,
#   or None when it is missing.
# notes: LeetCode calls Solution().method(...), so the method takes self first;
#   List and Optional come from typing, and Optional[int] means an int or None.
# ---
# @type-start
from typing import List, Optional


class Solution:
    def firstIndex(self, nums: List[int], target: int) -> Optional[int]:
        for i, num in enumerate(nums):
            if num == target:
                return i
        return None


# @type-end


# @tests
def test_first_index():
    s = Solution()
    assert s.firstIndex([4, 2, 4], 4) == 0
    assert s.firstIndex([4, 2, 4], 2) == 1
    assert s.firstIndex([1, 2], 3) is None
    assert s.firstIndex([], 0) is None


def test_signature_uses_typing():
    hints = Solution.firstIndex.__annotations__
    assert hints["nums"] == List[int]
    assert hints["return"] == Optional[int]
