"""Errors raised by the semver package."""


class InvalidVersion(ValueError):
    """The text is not a version of the form major.minor.patch[-pre]."""

    def __init__(self, text):
        super().__init__(f"not a version: {text!r}")
        self.text = text
