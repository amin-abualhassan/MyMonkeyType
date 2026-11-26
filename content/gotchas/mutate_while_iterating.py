# ---
# id: gotcha.mutate-while-iterating
# title: Don't mutate a list or dict while looping over it
# kind: gotcha
# topics: [iteration, mutability]
# structures: [list, hashmap]
# difficulty: easy
# sources: [core]
# tags: [remove, del, comprehension]
# prompt: Drop the even numbers from nums, and delete every key whose count is 0,
#   without changing either container while you loop over it.
# notes: Removing from a list you are looping over shifts the next item into the
#   current slot, so it gets skipped; deleting from a dict mid-loop raises
#   RuntimeError. Build a new list, or loop over a snapshot such as list(count).
# ---
nums = [2, 2, 3, 4, 5]
count = {"a": 0, "b": 2, "c": 0}

# @type-start
nums = [x for x in nums if x % 2 == 1]
for key in list(count):
    if count[key] == 0:
        del count[key]
# @type-end


# @tests
def test_filtered_safely():
    assert nums == [3, 5]
    assert count == {"b": 2}


def test_list_trap_skips_items():
    bad = [2, 2, 3, 4, 5]
    for x in bad:
        if x % 2 == 0:
            bad.remove(x)
    assert bad == [2, 3, 5]


def test_dict_trap_raises():
    bad = {"a": 0, "b": 2, "c": 0}
    raised = False
    try:
        for key in bad:
            if bad[key] == 0:
                del bad[key]
    except RuntimeError:
        raised = True
    assert raised
