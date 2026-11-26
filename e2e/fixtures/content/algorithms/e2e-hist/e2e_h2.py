# ---
# id: e2e.h2
# title: Alpha e2e fixture
# kind: algorithm
# topics: [array, hashing]
# patterns: [hashing, counting]
# structures: [hashmap]
# tags: [e2e-alpha, e2e-beta]
# difficulty: easy
# sources: [neetcode-150]
# leetcode: {id: 9002, slug: e2e-two}
# ---
zebra_count = {}


# @tests
def test_empty():
    assert zebra_count == {}
