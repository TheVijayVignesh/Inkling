"""Small generators for working through data lazily."""

from collections import deque
from itertools import islice


def take(iterable, count):
    """The first `count` items as a list."""
    return list(islice(iterable, count))


def chunked(iterable, size):
    """Lists of `size` items; the last one may be shorter."""
    items = iter(iterable)
    while True:
        chunk = list(islice(items, size))
        if not chunk:
            return
        yield chunk


def windowed(iterable, size):
    """Overlapping windows: 'abcd', 2 -> ('a', 'b'), ('b', 'c'), ('c', 'd')."""
    window = deque(maxlen=size)
    for item in iterable:
        window.append(item)
        if len(window) == size:
            yield window


def unique(iterable, key=None):
    """Items in order, skipping any whose key was already seen."""
    seen = set()
    for item in iterable:
        marker = item if key is None else key(item)
        if marker in seen:
            continue
        seen.add(marker)
        yield item


def flatten(nested):
    """Walk lists and tuples of any depth and yield the leaves."""
    for item in nested:
        if isinstance(item, (list, tuple)):
            yield from flatten(item)
        else:
            yield item
