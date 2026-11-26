# ---
# id: pattern.prefix-sum-hashmap
# title: Prefix sum + hashmap (count subarrays that sum to k)
# kind: pattern
# topics: [array, hashing]
# patterns: [prefix-sum, hashing, counting]
# structures: [counter]
# difficulty: medium
# sources: [core]
# tags: [subarray-sum]
# complexity: {time: "O(n)", space: "O(n)"}
# prompt: Return how many contiguous, non-empty subarrays of nums add up to exactly k.
#   nums may hold negatives and zeros.
# notes: A subarray ending here sums to k exactly when some earlier prefix equals
#   prefix - k, so add count[prefix - k] before recording the current prefix. Seed
#   count[0] = 1 for subarrays that start at index 0. Unlike a sliding window, it
#   handles negatives.
# ---
import random
from collections import Counter


# @type-start
def count_subarrays_with_sum(nums: list[int], k: int) -> int:
    count = Counter({0: 1})
    prefix = res = 0
    for x in nums:
        prefix += x
        res += count[prefix - k]
        count[prefix] += 1
    return res


# @type-end


# @tests
def test_count_subarrays_with_sum():
    assert count_subarrays_with_sum([2, 1, 3], 3) == 2
    assert count_subarrays_with_sum([1, -1, 1, -1], 0) == 4
    assert count_subarrays_with_sum([3, 4, -7, 3], 3) == 3


def test_edges():
    assert count_subarrays_with_sum([], 0) == 0
    assert count_subarrays_with_sum([5], 5) == 1
    assert count_subarrays_with_sum([0, 0, 0], 0) == 6
    assert count_subarrays_with_sum([1, 2], 10) == 0


def test_matches_brute_force():
    rng = random.Random(17)
    for _ in range(200):
        nums = [rng.randint(-3, 3) for _ in range(rng.randint(0, 10))]
        k = rng.randint(-4, 4)
        n = len(nums)
        expected = sum(
            1 for i in range(n) for j in range(i + 1, n + 1) if sum(nums[i:j]) == k
        )
        assert count_subarrays_with_sum(nums, k) == expected
