# ---
# id: lc.time-based-key-value-store
# title: Time Based Key Value Store
# kind: problem
# topics: [design, hashing, searching]
# patterns: [binary-search, design]
# structures: [hashmap, defaultdict, list]
# difficulty: medium
# sources: [neetcode-150, grind-75]
# leetcode: {id: 981, slug: time-based-key-value-store}
# related: [lc.binary-search]
# complexity: {time: "O(1) set, O(log n) get", space: "O(n)"}
# prompt: Build a versioned store with set(key, value, timestamp) and get(key,
#   timestamp).
#   get returns the value set for that key at the latest timestamp not after the one
#   asked for, or "" if there is none. Timestamps passed to set only ever increase.
# notes: Because set timestamps arrive in increasing order, each key's list of
#   (timestamp, value) pairs is already sorted; get binary searches it for the last
#   pair with timestamp <= the query, remembering the best candidate as it goes.
# ---
import random
from collections import defaultdict


# @prefill-start
class TimeMap:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.store = defaultdict(list)

    def set(self, key: str, value: str, timestamp: int) -> None:
        self.store[key].append((timestamp, value))

    def get(self, key: str, timestamp: int) -> str:
        values = self.store.get(key, [])
        res = ""
        lo, hi = 0, len(values) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if values[mid][0] <= timestamp:  # @blank
                res = values[mid][1]  # @blank
                lo = mid + 1
            else:
                hi = mid - 1
        return res


# @type-end


# @tests
def brute_time_map(ops):
    entries, out = [], []
    for op, key, value, ts in ops:
        if op == "set":
            entries.append((key, value, ts))
        else:
            best_ts, best = -1, ""
            for k, v, t in entries:
                if k == key and best_ts < t <= ts:
                    best_ts, best = t, v
            out.append(best)
    return out


def run(ops):
    tm = TimeMap()
    out = []
    for op, key, value, ts in ops:
        if op == "set":
            tm.set(key, value, ts)
        else:
            out.append(tm.get(key, ts))
    return out


def test_versions():
    tm = TimeMap()
    tm.set("color", "red", 3)
    tm.set("color", "blue", 7)
    tm.set("size", "L", 8)
    tm.set("color", "green", 10)
    assert tm.get("color", 2) == ""
    assert tm.get("color", 3) == "red"
    assert tm.get("color", 6) == "red"
    assert tm.get("color", 7) == "blue"
    assert tm.get("color", 9) == "blue"
    assert tm.get("color", 50) == "green"
    assert tm.get("size", 7) == ""
    assert tm.get("size", 8) == "L"


def test_unknown_key_and_single_entry():
    tm = TimeMap()
    assert tm.get("missing", 5) == ""
    tm.set("k", "v", 1)
    assert tm.get("k", 1) == "v"
    assert tm.get("k", 0) == ""
    assert tm.get("other", 1) == ""


def test_random_against_brute():
    rng = random.Random(981)
    for _ in range(300):
        ops, ts = [], 0
        for _ in range(rng.randint(1, 15)):
            key = rng.choice("abc")
            if rng.random() < 0.5:
                ts += rng.randint(1, 3)
                ops.append(("set", key, f"{key}{ts}", ts))
            else:
                ops.append(("get", key, None, rng.randint(0, ts + 2)))
        assert run(ops) == brute_time_map(ops)
