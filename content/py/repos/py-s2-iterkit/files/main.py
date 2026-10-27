from iterkit.core import chunked, flatten, take, unique, windowed
from iterkit.pipeline import Pipeline, counter, tap

print(list(chunked(range(7), 3)))
print(list(windowed("abcde", 3)))
print(list(unique(["Ann", "bob", "ANN", "Bob", "cy"], key=str.lower)))
print(list(flatten([1, [2, (3, [4])], [[5]]])))

log = []
pipe = Pipeline(range(1, 10)).pipe(tap("in", log)).pipe(lambda items: (n * n for n in items)).pipe(tap("sq", log))
print("before:", log)
print(take(pipe, 2))
print("after:", log)

ticket, other = counter(), counter(100)
print(ticket(), ticket(), other(), ticket())
