"""Every error the engine raises derives from TemplateError."""


class TemplateError(Exception):
    """Base class; `line` is the 1-based template line, when known."""

    def __init__(self, message, line=None):
        super().__init__(message)
        self.message = message
        self.line = line

    def __str__(self):
        if self.line is None:
            return self.message
        return f"{self.message} (line {self.line})"


class TemplateSyntaxError(TemplateError):
    """The template text is malformed."""


class UndefinedError(TemplateError):
    """A variable or filter is not defined."""
