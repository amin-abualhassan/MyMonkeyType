# ---
# id: lc.accounts-merge
# title: Accounts Merge
# kind: problem
# topics: [graph, union-find, hashing, sorting, string]
# patterns: [union-find, hashing]
# structures: [union-find, hashmap, defaultdict]
# difficulty: medium
# sources: [grind-75]
# leetcode: {id: 721, slug: accounts-merge}
# complexity: {time: "O(N log N)", space: "O(N)"}
# prompt: Each account is a list: a person's name, then email addresses. Two accounts
#   belong to one person when they share an email, directly or through a chain of
#   accounts; equal names alone prove nothing. Merge each person's accounts into one
#   entry, the name followed by all of their emails sorted. Entries may come in any
#   order.
# notes: Union accounts (by index) that share an email, remembering the first account
#   that owned each email; then group the emails by root and sort them. Names are not
#   unique, so never merge by name. N is the total number of emails.
# related: [ds.union-find]
# ---
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Solution:
    def accountsMerge(self, accounts: List[List[str]]) -> List[List[str]]:
        # @prefill-end
        # @type-start
        parent = list(range(len(accounts)))
        rank = [0] * len(accounts)

        def find(x: int) -> int:
            if parent[x] != x:
                parent[x] = find(parent[x])
            return parent[x]

        def union(a: int, b: int) -> bool:
            ra, rb = find(a), find(b)
            if ra == rb:
                return False
            if rank[ra] < rank[rb]:
                ra, rb = rb, ra
            parent[rb] = ra
            if rank[ra] == rank[rb]:
                rank[ra] += 1
            return True

        owner = {}
        for i, account in enumerate(accounts):
            for email in account[1:]:
                if email in owner:
                    union(i, owner[email])  # @blank
                else:
                    owner[email] = i
        groups = defaultdict(list)
        for email, i in owner.items():
            groups[find(i)].append(email)  # @blank
        return [[accounts[i][0]] + sorted(emails) for i, emails in groups.items()]


# @type-end


# @tests
def brute_accounts(accounts):
    groups = [[account[0], set(account[1:])] for account in accounts]
    merged = True
    while merged:
        merged = False
        for i in range(len(groups)):
            for j in range(i + 1, len(groups)):
                if groups[i][1] & groups[j][1]:
                    groups[i][1] |= groups.pop(j)[1]
                    merged = True
                    break
            if merged:
                break
    return sorted([name] + sorted(emails) for name, emails in groups)


def test_merges_by_shared_email_only():
    accounts = [
        ["Mia", "m1@a.io", "m2@a.io"],
        ["Ray", "r1@b.io"],
        ["Mia", "m3@a.io", "m1@a.io"],
        ["Mia", "m9@a.io"],
    ]
    assert sorted(Solution().accountsMerge(accounts)) == [
        ["Mia", "m1@a.io", "m2@a.io", "m3@a.io"],
        ["Mia", "m9@a.io"],
        ["Ray", "r1@b.io"],
    ]


def test_chain_of_accounts():
    accounts = [
        ["Lu", "a@x.io", "b@x.io"],
        ["Lu", "c@x.io", "d@x.io"],
        ["Lu", "b@x.io", "c@x.io"],
    ]
    res = Solution().accountsMerge(accounts)
    assert res == [["Lu", "a@x.io", "b@x.io", "c@x.io", "d@x.io"]]


def test_edges():
    s = Solution()
    assert s.accountsMerge([["Zed", "z@q.io"]]) == [["Zed", "z@q.io"]]
    assert s.accountsMerge([["Al", "y@q.io", "b@q.io"]]) == [["Al", "b@q.io", "y@q.io"]]
    twins = [["Jo", "j@q.io"], ["Jo", "j@q.io"]]
    assert s.accountsMerge(twins) == [["Jo", "j@q.io"]]


def random_accounts(rng):
    accounts = []
    for person in range(rng.randint(1, 5)):
        name = rng.choice(["Ana", "Bo", "Cy"])
        pool = [f"p{person}e{k}@x.io" for k in range(4)]
        for _ in range(rng.randint(1, 3)):
            emails = rng.sample(pool, rng.randint(1, 3))
            accounts.append([name] + emails)
    rng.shuffle(accounts)
    return accounts


def test_random_against_brute():
    rng = random.Random(721)
    for _ in range(300):
        accounts = random_accounts(rng)
        res = sorted(Solution().accountsMerge(accounts))
        assert res == brute_accounts(accounts)
