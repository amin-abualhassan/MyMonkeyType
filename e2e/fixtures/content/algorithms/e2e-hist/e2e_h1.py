# ---
# id: e2e.h1
# title: Delta e2e fixture
# kind: algorithm
# topics: [array, sorting]
# patterns: [two-pointers]
# structures: [list]
# tags: [e2e-alpha]
# difficulty: medium
# sources: [core]
# leetcode: {id: 9001, slug: e2e-one}
# prompt: Return the sum of two numbers.
# notes: Delta note.
# ---


# @prefill-start
def add(a, b):
    # @prefill-end
    # @type-start
    total = a + b
    return total


# @type-end


# @tests
def test_add():
    assert add(1, 2) == 3
