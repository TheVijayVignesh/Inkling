"""Errors of the interpreter. All of them derive from LispError so a REPL can catch one class."""


class LispError(Exception):
    """Base class for every error the interpreter reports."""


class LispSyntaxError(LispError):
    """The text cannot be read as a program."""


class LispNameError(LispError):
    """A symbol has no value."""


class LispTypeError(LispError):
    """A value was used in a way it does not support."""
