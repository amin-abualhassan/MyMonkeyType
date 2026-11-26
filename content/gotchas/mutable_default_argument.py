# ---
# id: gotcha.mutable-default-argument
# title: Mutable default argument: default to None
# kind: gotcha
# topics: [mutability, scope]
# structures: [list]
# difficulty: easy
# sources: [core]
# tags: [defaults, functions]
# prompt: Write append_to(x, items=None) that appends x to items and returns it,
#   starting a fresh list on every call that passes no list.
# notes: A default value is evaluated once, when the def runs, so `items=[]` is one
#   list shared by every call. Default to None and create the list inside the body.
# ---


# @type-start
def append_to(x: int, items: list[int] | None = None) -> list[int]:
    if items is None:
        items = []
    items.append(x)
    return items


# @type-end


# @tests
def test_each_call_gets_a_fresh_list():
    assert append_to(1) == [1]
    assert append_to(2) == [2]
    assert append_to(3) is not append_to(3)


def test_passed_list_is_used():
    shared = [0]
    assert append_to(5, shared) is shared
    assert shared == [0, 5]


def test_the_trap_it_avoids():
    def bad(x: int, items: list[int] = []) -> list[int]:
        items.append(x)
        return items

    bad(1)
    assert bad(2) == [1, 2]
    assert bad.__defaults__[0] == [1, 2]
