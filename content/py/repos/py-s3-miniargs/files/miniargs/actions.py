"""What happens to the namespace when an option is seen. Actions register themselves by name."""

from functools import wraps

ACTIONS = {}


def action(name, *, takes_value):
    """Decorator: register a function (namespace, dest, value) under `name`."""

    def decorator(func):
        @wraps(func)
        def wrapper(namespace, dest, value=None):
            func(namespace, dest, value)
            return namespace

        wrapper.takes_value = takes_value
        ACTIONS[name] = wrapper
        return wrapper

    return decorator


@action("store", takes_value=True)
def store(namespace, dest, value):
    setattr(namespace, dest, value)


@action("store_true", takes_value=False)
def store_true(namespace, dest, value):
    setattr(namespace, dest, True)


@action("count", takes_value=False)
def count(namespace, dest, value):
    setattr(namespace, dest, getattr(namespace, dest) + 1)


@action("append", takes_value=True)
def append(namespace, dest, value):
    getattr(namespace, dest).append(value)
