# ---
# id: lc.design-twitter
# title: Design Twitter
# kind: problem
# topics: [design, heap, hashing]
# patterns: [design, top-k]
# structures: [heap, hashmap, set, defaultdict]
# difficulty: medium
# sources: [neetcode-150]
# leetcode: {id: 355, slug: design-twitter}
# related: [lc.merge-k-sorted-lists]
# complexity: {time: "O(F + 10 log F) feed, O(1) others", space: "O(posts + follows)"}
# prompt: Design a tiny social feed. postTweet(userId, tweetId) publishes a post,
#   follow and unfollow(followerId, followeeId) change who sees whom, and
#   getNewsFeed(userId) returns the ids of the 10 newest posts written by the user or
#   by anyone they follow, newest first.
# notes: Each user's posts are a list in time order, so the feed is a k-way merge:
#   seed a heap with every followed user's newest post as (-time, ...) and keep
#   pushing the post just before the one you pop, stopping after 10.
# blanks: ["(-time, tweet_id, uid, i)", "(-prev_time, prev_id, uid, i - 1)"]
# ---
import heapq
import random
from collections import defaultdict
from typing import List


# @prefill-start
class Twitter:
    # @prefill-end
    # @type-start
    def __init__(self):
        self.time = 0
        self.tweets = defaultdict(list)
        self.following = defaultdict(set)

    def postTweet(self, userId: int, tweetId: int) -> None:
        self.tweets[userId].append((self.time, tweetId))
        self.time += 1

    def getNewsFeed(self, userId: int) -> List[int]:
        heap = []
        for uid in self.following[userId] | {userId}:
            if self.tweets[uid]:
                i = len(self.tweets[uid]) - 1
                time, tweet_id = self.tweets[uid][i]
                heap.append((-time, tweet_id, uid, i))
        heapq.heapify(heap)
        res = []
        while heap and len(res) < 10:
            _, tweet_id, uid, i = heapq.heappop(heap)
            res.append(tweet_id)
            if i > 0:
                prev_time, prev_id = self.tweets[uid][i - 1]
                heapq.heappush(heap, (-prev_time, prev_id, uid, i - 1))
        return res

    def follow(self, followerId: int, followeeId: int) -> None:
        self.following[followerId].add(followeeId)

    def unfollow(self, followerId: int, followeeId: int) -> None:
        self.following[followerId].discard(followeeId)


# @type-end


# @tests
def test_follow_and_unfollow():
    t = Twitter()
    t.postTweet(1, 101)
    t.postTweet(2, 201)
    assert t.getNewsFeed(1) == [101]
    t.follow(1, 2)
    assert t.getNewsFeed(1) == [201, 101]
    t.postTweet(1, 102)
    assert t.getNewsFeed(1) == [102, 201, 101]
    t.unfollow(1, 2)
    assert t.getNewsFeed(1) == [102, 101]
    assert t.getNewsFeed(2) == [201]


def test_feed_caps_at_ten():
    t = Twitter()
    for tweet_id in range(15):
        t.postTweet(tweet_id % 3, tweet_id)
    t.follow(0, 1)
    t.follow(0, 2)
    assert t.getNewsFeed(0) == [14, 13, 12, 11, 10, 9, 8, 7, 6, 5]
    assert t.getNewsFeed(1) == [13, 10, 7, 4, 1]


def test_edges():
    t = Twitter()
    assert t.getNewsFeed(5) == []
    t.unfollow(5, 6)
    t.follow(5, 6)
    t.follow(5, 6)
    assert t.getNewsFeed(5) == []
    t.postTweet(6, 60)
    assert t.getNewsFeed(5) == [60]
    t.unfollow(5, 6)
    assert t.getNewsFeed(5) == []


def brute_feed(posts, following, user):
    authors = following.get(user, set()) | {user}
    return [tweet_id for author, tweet_id in reversed(posts) if author in authors][:10]


def test_random_against_brute():
    rng = random.Random(355)
    for _ in range(200):
        t, posts, following = Twitter(), [], {}
        next_id = 0
        for _ in range(30):
            op = rng.choice(["post", "post", "follow", "unfollow", "feed"])
            a, b = rng.sample(range(4), 2)
            if op == "post":
                t.postTweet(a, next_id)
                posts.append((a, next_id))
                next_id += 1
            elif op == "follow":
                t.follow(a, b)
                following.setdefault(a, set()).add(b)
            elif op == "unfollow":
                t.unfollow(a, b)
                following.setdefault(a, set()).discard(b)
            else:
                assert t.getNewsFeed(a) == brute_feed(posts, following, a)
