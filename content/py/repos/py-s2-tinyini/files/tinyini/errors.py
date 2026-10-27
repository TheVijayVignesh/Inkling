"""Errors raised while reading INI text."""


class IniError(ValueError):
    """The text is not valid INI; `number` is the 1-based line that is wrong."""

    def __init__(self, number, message):
        super().__init__(f"line {number}: {message}")
        self.number = number
        self.reason = message


class DuplicateSection(IniError):
    """A section header appears twice."""
