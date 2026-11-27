# ---
# id: gotcha.sort-returns-none
# title: sorted() returns a new list, list.sort() returns None
# kind: gotcha
# topics: [sorting, iteration]
# structures: [list, iterator]
# difficulty: easy
# sources: [core]
# tags: [sorted, reversed, in-place]
# prompt: Keep a copy of words sorted by length, then sort words itself alphabetically
#   in place, then build a list of the words in reverse order.
# notes: list.sort() sorts in place and returns None (so `words = words.sort()` loses
#   the list), while sorted() returns a new list. reversed() returns a one-pass
#   iterator, not a list: wrap it in list() to index or reuse it.
# related: [py.sorting]
# ---
words = ["pear", "fig", "apple", "kiwi"]

# @type-start
by_len = sorted(words, key=len)  # @blank
words.sort()  # @blank
back = list(reversed(words))
# @type-end


# @tests
def test_results():
    assert by_len == ["fig", "pear", "kiwi", "apple"]
    assert words == ["apple", "fig", "kiwi", "pear"]
    assert back == ["pear", "kiwi", "fig", "apple"]
    assert by_len is not words


def test_sort_trap_loses_the_list():
    nums = [3, 1, 2]
    nums = nums.sort()
    assert nums is None
    kept = [3, 1, 2]
    assert sorted(kept) == [1, 2, 3]
    assert kept == [3, 1, 2]


def test_reversed_trap_is_one_pass():
    it = reversed([1, 2, 3])
    assert it != [3, 2, 1]
    assert list(it) == [3, 2, 1]
    assert list(it) == []
    raised = False
    try:
        reversed([1, 2, 3])[0]
    except TypeError:
        raised = True
    assert raised
