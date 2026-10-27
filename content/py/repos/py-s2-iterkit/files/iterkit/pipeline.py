"""Chain generator steps and watch when each one runs."""


def counter(start=0):
    """Return a function that gives start+1, start+2, ... on successive calls."""
    count = start

    def next_value():
        nonlocal count
        count += 1
        return count

    return next_value


def tap(label, log):
    """A step that passes items through and appends 'label:item' to `log` as each one goes by."""

    def step(iterable):
        for item in iterable:
            log.append(f"{label}:{item}")
            yield item

    return step


class Pipeline:
    def __init__(self, source):
        self._source = source

    def pipe(self, step):
        return Pipeline(step(self._source))

    def __iter__(self):
        return iter(self._source)
