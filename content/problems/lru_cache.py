# ---
# id: lc.lru-cache
# title: LRU Cache
# kind: problem
# topics: [design, hashing, linked-list]
# structures: [hashmap, doubly-linked-list]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 146, slug: lru-cache}
# related: [ds.lru-cache-linked-list, ds.lru-cache]
# complexity: {time: "O(1) per operation", space: "O(capacity)"}
# prompt: Build a key-value cache with a fixed capacity. get(key) gives the stored
#   value or -1; put(key, value) adds or updates a key, and when that pushes the
#   size past capacity, the key unused for the longest time is thrown out. Both
#   calls must run in O(1).
# notes: A dict maps key to node in a doubly linked list between two sentinels; the
#   most recent node sits just before tail, so evict head.next. Nodes keep their key
#   so eviction can delete it from the dict.
# ---


class Node:
    def __init__(self, key=0, val=0):
        self.key = key
        self.val = val
        self.prev = None
        self.next = None


# @prefill-start
class LRUCache:
    # @prefill-end
    # @type-start
    def __init__(self, capacity: int):
        self.capacity = capacity
        self.cache = {}
        self.head = Node()
        self.tail = Node()
        self.head.next = self.tail
        self.tail.prev = self.head

    def _remove(self, node: Node) -> None:
        node.prev.next = node.next
        node.next.prev = node.prev

    def _insert(self, node: Node) -> None:
        node.prev = self.tail.prev
        node.next = self.tail
        self.tail.prev.next = node
        self.tail.prev = node

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        node = self.cache[key]
        self._remove(node)
        self._insert(node)
        return node.val

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self._remove(self.cache[key])
        node = Node(key, value)
        self.cache[key] = node
        self._insert(node)
        if len(self.cache) > self.capacity:
            lru = self.head.next
            self._remove(lru)
            del self.cache[lru.key]


# @type-end


# @tests
def keys_in_order(cache):
    out = []
    node = cache.head.next
    while node is not cache.tail:
        out.append(node.key)
        node = node.next
    return out


def test_evicts_least_recent():
    c = LRUCache(2)
    c.put(5, 50)
    c.put(6, 60)
    assert c.get(5) == 50
    c.put(7, 70)
    assert c.get(6) == -1
    assert c.get(5) == 50
    assert c.get(7) == 70
    assert keys_in_order(c) == [5, 7]


def test_update_refreshes_key():
    c = LRUCache(2)
    c.put(1, 10)
    c.put(2, 20)
    c.put(1, 11)
    c.put(3, 30)
    assert c.get(2) == -1
    assert c.get(1) == 11
    assert len(c.cache) == 2


def test_capacity_one_and_misses():
    c = LRUCache(1)
    assert c.get(4) == -1
    c.put(4, 40)
    c.put(8, 80)
    assert c.get(4) == -1
    assert c.get(8) == 80
    c.put(8, 81)
    assert c.get(8) == 81
    assert keys_in_order(c) == [8]
