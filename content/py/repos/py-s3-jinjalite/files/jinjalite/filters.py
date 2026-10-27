"""Filters: one-argument functions applied with {{ value | name }}."""

from functools import wraps

from jinjalite.errors import UndefinedError

FILTERS = {}


def register(name):
    """Decorator: store the function in FILTERS under `name`; None becomes an empty string."""

    def decorator(func):
        @wraps(func)
        def wrapper(value):
            if value is None:
                return ""
            return func(value)

        FILTERS[name] = wrapper
        return wrapper

    return decorator


@register("upper")
def upper(value):
    return str(value).upper()


@register("title")
def title(value):
    return str(value).title()


@register("length")
def length(value):
    return len(value)


@register("sort")
def sort(value):
    return sorted(value)


@register("join")
def join(value):
    return ", ".join(str(item) for item in value)


def apply(name, value):
    """Run the filter called `name` on `value`."""
    try:
        func = FILTERS[name]
    except KeyError:
        raise UndefinedError(f"unknown filter {name!r}") from None
    return func(value)
