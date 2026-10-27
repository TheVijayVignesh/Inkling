"""Errors raised while reading a command line."""


class ArgumentError(Exception):
    """The command line is wrong; `usage` is the usage text to print with the message."""

    def __init__(self, message, usage=""):
        super().__init__(message)
        self.message = message
        self.usage = usage


class UnknownCommand(ArgumentError):
    """The first word did not name a subcommand."""
