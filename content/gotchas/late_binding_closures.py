# ---
# id: gotcha.late-binding-closures
# title: Bind the loop variable when making lambdas in a loop
# kind: gotcha
# topics: [scope, functional]
# structures: [list]
# difficulty: easy
# sources: [core]
# tags: [closures, lambda, defaults]
# prompt: Build a list of three functions where the i-th one adds i to its argument,
#   creating them with a lambda inside a for loop.
# notes: A closure looks up i when it is called, not when it is made, so every
#   lambda sees the loop's last i. Freeze the current value as a default argument,
#   lambda x, i=i: x + i (or use a factory function).
# related: [gotcha.mutable-default-argument]
# ---


# @type-start
adders = []
for i in range(3):
    adders.append(lambda x, i=i: x + i)
# @type-end


# @tests
def test_each_lambda_keeps_its_own_i():
    assert [f(10) for f in adders] == [10, 11, 12]
    assert adders[0](0) == 0
    assert adders[2](-2) == 0


def test_the_trap_it_avoids():
    bad = []
    for j in range(3):
        bad.append(lambda x: x + j)
    assert [f(10) for f in bad] == [12, 12, 12]
    also_bad = [lambda x: x + k for k in range(3)]
    assert [f(10) for f in also_bad] == [12, 12, 12]
