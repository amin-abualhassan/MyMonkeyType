# ---
# id: ds.lru-cache
# title: LRU cache (OrderedDict)
# kind: data-structure
# topics: [design, hashing]
# structures: [ordered-dict, hashmap]
# difficulty: medium
# sources: [core]
# complexity: {time: "O(1) per operation", space: "O(capacity)"}
# prompt: A cache holding at most capacity keys. get(key) returns the value or -1;
#   put(key, value) inserts or overwrites, then evicts the least recently used key
#   if over capacity. Both get and put count as a use.
# notes: OrderedDict keeps keys in use order: move_to_end on every hit, and
#   popitem(last=False) drops the oldest key.
# related: [lc.lru-cache, ds.lru-cache-linked-list]
# ---
from collections import OrderedDict


# @prefill-start
class LRUCache:
    # @prefill-end
    # @type-start
    def __init__(self, capacity: int) -> None:
        self.capacity = capacity
        self.cache: OrderedDict[int, int] = OrderedDict()

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        self.cache.move_to_end(key)
        return self.cache[key]

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self.cache.move_to_end(key)
        self.cache[key] = value
        if len(self.cache) > self.capacity:
            self.cache.popitem(last=False)


# @type-end


# @tests
def test_evicts_least_recently_used():
    c = LRUCache(2)
    c.put(1, 10)
    c.put(2, 20)
    assert c.get(1) == 10
    c.put(3, 30)
    assert c.get(2) == -1
    assert c.get(1) == 10
    assert c.get(3) == 30


def test_overwrite_refreshes_and_updates():
    c = LRUCache(2)
    c.put(1, 10)
    c.put(2, 20)
    c.put(1, 11)
    c.put(3, 30)
    assert c.get(1) == 11
    assert c.get(2) == -1
    assert list(c.cache) == [3, 1]


def test_capacity_one_and_missing_key():
    c = LRUCache(1)
    assert c.get(7) == -1
    c.put(7, 70)
    c.put(8, 80)
    assert c.get(7) == -1
    assert c.get(8) == 80
