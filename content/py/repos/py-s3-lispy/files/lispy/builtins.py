"""The global environment: arithmetic, comparison, lists and display."""

import math
import operator

from lispy.env import Env
from lispy.errors import LispTypeError
from lispy.reader import Symbol


def to_text(value):
    """Program syntax for a value: lists in parentheses, #t and #f, strings in quotes."""
    if value is True:
        return "#t"
    if value is False:
        return "#f"
    if isinstance(value, Symbol):
        return value.name
    if isinstance(value, str):
        return f'"{value}"'
    if isinstance(value, list):
        return "(" + " ".join(to_text(item) for item in value) + ")"
    return str(value)


def divide(a, b):
    if b == 0:
        raise LispTypeError("division by zero")
    return a / b


def car(items):
    if not items:
        raise LispTypeError("car of an empty list")
    return items[0]


def standard_env():
    env = Env()
    env.vars.update(
        {
            "+": lambda *nums: sum(nums),
            "-": lambda a, *rest: -a if not rest else a - sum(rest),
            "*": lambda *nums: math.prod(nums),
            "/": divide,
            "<": operator.lt,
            ">": operator.gt,
            "=": operator.eq,
            "list": lambda *items: list(items),
            "car": car,
            "cdr": lambda items: items[1:],
            "cons": lambda head, tail: [head, *tail],
            "null?": lambda items: items == [],
            "map": lambda fn, items: [fn(item) for item in items],
            "display": lambda value: print(to_text(value)),
        }
    )
    return env
