# ---
# id: ds.lru-cache-linked-list
# title: LRU cache (dict + doubly linked list)
# kind: data-structure
# topics: [design, hashing, linked-list]
# structures: [hashmap, doubly-linked-list]
# difficulty: medium
# sources: [core]
# variant_of: ds.lru-cache
# complexity: {time: "O(1) per operation", space: "O(capacity)"}
# prompt: Same LRU cache without OrderedDict. get(key) returns the value or -1;
#   put(key, value) inserts or overwrites and evicts the least recently used key
#   when over capacity.
# notes: Two sentinel nodes mean no None checks. The dict maps key to node; the most
#   recent node sits just before tail, so evict head.next. Nodes store their key so
#   eviction can delete it from the dict.
# ---


# @type-start
class Node:
    def __init__(self, key: int, val: int) -> None:
        self.key = key
        self.val = val
        self.prev = None
        self.next = None


class LRUCache:
    def __init__(self, capacity: int) -> None:
        self.capacity = capacity
        self.cache: dict[int, Node] = {}
        self.head = Node(0, 0)
        self.tail = Node(0, 0)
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
def keys_in_order(c):
    out = []
    node = c.head.next
    while node is not c.tail:
        out.append(node.key)
        node = node.next
    return out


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
    assert keys_in_order(c) == [3, 1]
    assert sorted(c.cache) == [1, 3]


def test_capacity_one_and_missing_key():
    c = LRUCache(1)
    assert c.get(7) == -1
    c.put(7, 70)
    c.put(8, 80)
    assert c.get(7) == -1
    assert c.get(8) == 80
    assert keys_in_order(c) == [8]
